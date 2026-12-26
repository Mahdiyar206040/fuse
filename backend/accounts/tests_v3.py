from django.contrib.auth import get_user_model
from django.test import TestCase

from .models import (Channel, ChannelMessage, PollVote, Role, Server, ServerBan,
                     ServerMember, UserSettings)


class V3FeatureTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.owner = User.objects.create_user(username="owner_v3", password="pass-12345", email="owner_v3@test.io")
        self.member = User.objects.create_user(username="member_v3", password="pass-12345", email="member_v3@test.io")
        self.other = User.objects.create_user(username="other_v3", password="pass-12345", email="other_v3@test.io")
        self.server = Server.objects.create(name="سرور v3", owner=self.owner, invite_code="inv-v3")
        ServerMember.objects.create(server=self.server, user=self.owner, role="owner")
        ServerMember.objects.create(server=self.server, user=self.member)
        ServerMember.objects.create(server=self.server, user=self.other)
        self.channel = Channel.objects.create(server=self.server, name="گپ عمومی", kind="text")
        self.stage = Channel.objects.create(server=self.server, name="صحنه", kind="stage")
        self.client.force_login(self.owner)

    def _login(self, user):
        self.client.force_login(user)

    def test_topic_view_override_hides_channel_and_blocks_messages(self):
        role = Role.objects.create(server=self.server, name="مهمان", color="#38bdf8")
        ServerMember.objects.filter(server=self.server, user=self.member).update(role_ref=role)
        self._login(self.member)
        response = self.client.get("/api/servers/")
        self.assertEqual(response.status_code, 200)
        visible = self._channel_ids(response)
        self.assertIn(self.channel.id, visible)
        # denying view hides the channel and blocks message access
        self._login(self.owner)
        response = self.client.patch(f"/api/servers/{self.server.id}/channels/{self.channel.id}/",
                                     content_type="application/json",
                                     data='{"perm_overrides": {"%d": {"view": false}}}' % role.pk)
        self.assertEqual(response.status_code, 200)
        self._login(self.member)
        response = self.client.get("/api/servers/")
        self.assertNotIn(self.channel.id, self._channel_ids(response))
        response = self.client.get(f"/api/channels/{self.channel.id}/messages/")
        self.assertEqual(response.status_code, 403)
        # admins still see it
        self._login(self.owner)
        response = self.client.get("/api/servers/")
        self.assertIn(self.channel.id, self._channel_ids(response))

    def test_topic_send_override_blocks_posting(self):
        role = Role.objects.create(server=self.server, name="ساکت", color="#fb7185")
        ServerMember.objects.filter(server=self.server, user=self.member).update(role_ref=role)
        self.client.patch(f"/api/servers/{self.server.id}/channels/{self.channel.id}/",
                          content_type="application/json",
                          data='{"perm_overrides": {"%d": {"send": false}}}' % role.pk)
        self._login(self.member)
        response = self.client.post(f"/api/channels/{self.channel.id}/send/",
                                    content_type="application/json", data='{"content": "سلام"}')
        self.assertEqual(response.status_code, 403)

    def test_reaction_allowlist_is_enforced(self):
        response = self.client.patch(f"/api/servers/{self.server.id}/reactions/",
                                     content_type="application/json", data='{"allowed": ["🔥"]}')
        self.assertEqual(response.status_code, 200)
        message = ChannelMessage.objects.create(channel=self.channel, sender=self.owner, content="سلام")
        self._login(self.member)
        ok = self.client.post(f"/api/channels/{self.channel.id}/messages/{message.id}/react/",
                              content_type="application/json", data='{"emoji": "🔥"}')
        self.assertEqual(ok.status_code, 200)
        blocked = self.client.post(f"/api/channels/{self.channel.id}/messages/{message.id}/react/",
                                   content_type="application/json", data='{"emoji": "😂"}')
        self.assertEqual(blocked.status_code, 403)

    def test_stage_manager_role_can_mute_and_lock_chat(self):
        role = Role.objects.create(server=self.server, name="مدیر صحنه", color="#4adebb",
                                   perms={"manage_stage": True})
        ServerMember.objects.filter(server=self.server, user=self.member).update(role_ref=role)
        self.stage.stage_speakers = [self.owner.id]
        self.stage.save(update_fields=["stage_speakers"])
        self._login(self.member)
        response = self.client.post(f"/api/channels/{self.stage.id}/stage/",
                                    content_type="application/json",
                                    data='{"action": "mute", "user_id": %d}' % self.owner.id)
        self.assertEqual(response.status_code, 200)
        response = self.client.post(f"/api/channels/{self.stage.id}/stage/",
                                    content_type="application/json", data='{"action": "lock_chat"}')
        self.assertEqual(response.status_code, 200)
        response = self.client.get(f"/api/channels/{self.stage.id}/messages/")
        stage = response.json()["stage"]
        self.assertTrue(stage["chat_locked"])
        self.assertTrue(stage["speakers"][0]["muted"])
        # muted speaker cannot stream audio
        self._login(self.owner)
        blocked = self.client.post(f"/api/channels/{self.stage.id}/stage/stream/",
                                   content_type="application/json",
                                   data='{"kind": "audio", "data": "data:audio/webm;base64,SGVsbG8="}')
        self.assertEqual(blocked.status_code, 403)

    def test_member_kick_and_ban_flow(self):
        membership = ServerMember.objects.get(server=self.server, user=self.member)
        response = self.client.post(f"/api/servers/{self.server.id}/members/{membership.id}/ban/",
                                    content_type="application/json", data='{"reason": "تخلف"}')
        self.assertEqual(response.status_code, 200)
        self.assertFalse(ServerMember.objects.filter(pk=membership.id).exists())
        self._login(self.member)
        response = self.client.post("/api/servers/join/", content_type="application/json",
                                    data='{"invite_code": "inv-v3"}')
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["error"], "banned_from_server")

    def test_wallet_topup_and_transactions(self):
        self._login(self.member)
        response = self.client.get("/api/wallet/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["balance"], 0)
        response = self.client.post("/api/wallet/topup/", content_type="application/json",
                                    data='{"amount": 100000}')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["balance"], 100000)
        invalid = self.client.post("/api/wallet/topup/", content_type="application/json",
                                   data='{"amount": 7}')
        self.assertEqual(invalid.status_code, 400)
        response = self.client.get("/api/wallet/")
        self.assertEqual(len(response.json()["transactions"]), 1)

    def test_poll_vote_and_raffle_draw(self):
        message = ChannelMessage.objects.create(
            channel=self.channel, sender=self.owner, content="",
            extra_data={"type": "poll", "question": "کدام؟", "options": ["الف", "ب"]})
        self._login(self.member)
        response = self.client.post(f"/api/channels/{self.channel.id}/messages/{message.id}/vote/",
                                    content_type="application/json", data='{"choice": 1}')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["extra"]["counts"], [0, 1])
        self.assertEqual(response.json()["extra"]["my_vote"], 1)
        raffle = ChannelMessage.objects.create(
            channel=self.channel, sender=self.owner, content="",
            extra_data={"type": "raffle", "prize": "جایزه", "winners_count": 1})
        self.client.post(f"/api/channels/{self.channel.id}/messages/{raffle.id}/vote/",
                         content_type="application/json", data="{}")
        self.assertEqual(PollVote.objects.filter(channel_message=raffle).count(), 1)
        self._login(self.owner)
        response = self.client.post(f"/api/channels/{self.channel.id}/messages/{raffle.id}/draw/",
                                    content_type="application/json", data="{}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()["extra"]["winners"]), 1)
        again = self.client.post(f"/api/channels/{self.channel.id}/messages/{raffle.id}/draw/",
                                 content_type="application/json", data="{}")
        self.assertEqual(again.status_code, 409)

    def test_role_permission_gating_on_role_management(self):
        role = Role.objects.create(server=self.server, name="کارمند", color="#38bdf8",
                                   perms={"manage_roles": False})
        ServerMember.objects.filter(server=self.server, user=self.member).update(role_ref=role)
        self._login(self.member)
        denied = self.client.post(f"/api/servers/{self.server.id}/roles/",
                                  content_type="application/json", data='{"name": "نقش تازه"}')
        self.assertEqual(denied.status_code, 403)
        role.perms = {"manage_roles": True}
        role.save(update_fields=["perms"])
        allowed = self.client.post(f"/api/servers/{self.server.id}/roles/",
                                   content_type="application/json",
                                   data='{"name": "نقش تازه", "perms": {"manage_stage": true}}')
        self.assertEqual(allowed.status_code, 201)
        self.assertTrue(allowed.json()["role"]["perms"]["manage_stage"])

    def _channel_ids(self, response):
        servers = response.json()["servers"]
        server = next(s for s in servers if s["id"] == self.server.id)
        return {c["id"] for c in server["channels"]}
