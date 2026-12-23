-- Campaign Studio database for XAMPP / MariaDB.
-- Database name: tha_campaign_studio
-- Default XAMPP login: socket /opt/lampp/var/mysql/mysql.sock, user root, password empty.
--
-- phpMyAdmin: http://localhost:81/phpmyadmin
-- Import this file on the Import tab, or open the app once and it creates
-- the same tables on first use (db.php + tenant.php + studio-ops.php also migrate).
--
-- The default workspace user is inserted by the app (not by this file):
--   email:    events@techhubafrica.org
--   password: events@techhubafrica.org (change it after first sign-in)

CREATE DATABASE IF NOT EXISTS tha_campaign_studio
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tha_campaign_studio;

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `app_settings` (
  `scope` varchar(32) NOT NULL,
  `payload` longtext NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`scope`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `campaign_recipients` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `campaign_id` varchar(80) NOT NULL,
  `email` varchar(190) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `reason` varchar(1000) NOT NULL DEFAULT '',
  `open_token` varchar(80) DEFAULT NULL,
  `opened_at` bigint(20) DEFAULT NULL,
  `last_opened_at` bigint(20) DEFAULT NULL,
  `open_count` int(10) unsigned NOT NULL DEFAULT 0,
  `click_count` int(10) unsigned NOT NULL DEFAULT 0,
  `first_clicked_at` bigint(20) DEFAULT NULL,
  `last_clicked_at` bigint(20) DEFAULT NULL,
  `read_at` bigint(20) DEFAULT NULL,
  `read_count` int(10) unsigned NOT NULL DEFAULT 0,
  `bounced_at` bigint(20) DEFAULT NULL,
  `bounce_type` varchar(20) NOT NULL DEFAULT '',
  `bounce_reason` varchar(500) NOT NULL DEFAULT '',
  `replied_at` bigint(20) DEFAULT NULL,
  `reminder_count` int(10) unsigned NOT NULL DEFAULT 0,
  `unsubscribed_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_campaign_recipient` (`campaign_id`,`email`),
  KEY `idx_campaign_recipient_token` (`open_token`),
  CONSTRAINT `fk_campaign_recipients_campaign` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `campaigns` (
  `id` varchar(80) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `event_name` varchar(200) NOT NULL DEFAULT '',
  `subject` varchar(300) NOT NULL DEFAULT '',
  `message` mediumtext NOT NULL,
  `from_name` varchar(200) NOT NULL DEFAULT '',
  `from_email` varchar(190) NOT NULL DEFAULT '',
  `reply_to` varchar(190) NOT NULL DEFAULT '',
  `send_mode` varchar(20) NOT NULL DEFAULT 'immediate',
  `batch_size` int(10) unsigned NOT NULL DEFAULT 0,
  `batch_count` int(10) unsigned NOT NULL DEFAULT 0,
  `batches_done` int(10) unsigned NOT NULL DEFAULT 0,
  `stopped` tinyint(1) NOT NULL DEFAULT 0,
  `success_count` int(10) unsigned NOT NULL DEFAULT 0,
  `failed_count` int(10) unsigned NOT NULL DEFAULT 0,
  `attachment_names` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `organization_id` int(10) unsigned NOT NULL DEFAULT 1,
  `lifecycle` varchar(20) NOT NULL DEFAULT 'active',
  `trashed_at` bigint(20) DEFAULT NULL,
  `purge_after` bigint(20) DEFAULT NULL,
  `vault_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_campaigns_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `click_events` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `token` varchar(80) NOT NULL,
  `url` varchar(2000) NOT NULL,
  `clicked_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_click_token` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `contacts` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `name` varchar(200) NOT NULL DEFAULT '',
  `gender` varchar(60) NOT NULL DEFAULT '',
  `ethnicity` varchar(80) NOT NULL DEFAULT '',
  `language` varchar(40) NOT NULL DEFAULT '',
  `country` varchar(80) NOT NULL DEFAULT '',
  `city` varchar(80) NOT NULL DEFAULT '',
  `department` varchar(120) NOT NULL DEFAULT '',
  `tags` varchar(500) NOT NULL DEFAULT '',
  `custom_json` longtext DEFAULT NULL,
  `consent` tinyint(1) NOT NULL DEFAULT 1,
  `suppressed` tinyint(1) NOT NULL DEFAULT 0,
  `suppress_reason` varchar(80) NOT NULL DEFAULT '',
  `source` varchar(40) NOT NULL DEFAULT 'import',
  `lifecycle` varchar(20) NOT NULL DEFAULT 'active',
  `trashed_at` bigint(20) DEFAULT NULL,
  `purge_after` bigint(20) DEFAULT NULL,
  `vault_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_contact_org_email` (`organization_id`,`email`),
  KEY `idx_contact_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `email_opens` (
  `token` varchar(80) NOT NULL,
  `first_opened_at` bigint(20) NOT NULL,
  `last_opened_at` bigint(20) NOT NULL,
  `open_count` int(10) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `event_people` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `event_id` varchar(80) NOT NULL,
  `name` varchar(200) NOT NULL DEFAULT '',
  `email` varchar(190) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_event_person` (`event_id`,`email`),
  CONSTRAINT `fk_event_people_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `events` (
  `id` varchar(80) NOT NULL,
  `name` varchar(200) NOT NULL,
  `description` varchar(1000) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `organization_id` int(10) unsigned NOT NULL DEFAULT 1,
  `lifecycle` varchar(20) NOT NULL DEFAULT 'active',
  `trashed_at` bigint(20) DEFAULT NULL,
  `purge_after` bigint(20) DEFAULT NULL,
  `vault_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `global_suppressions` (
  `email` varchar(190) NOT NULL,
  `reason` varchar(80) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `login_events` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int(10) unsigned NOT NULL DEFAULT 0,
  `email` varchar(190) NOT NULL DEFAULT '',
  `organization_id` int(10) unsigned NOT NULL DEFAULT 0,
  `outcome` varchar(20) NOT NULL DEFAULT 'failed',
  `ip` varchar(64) NOT NULL DEFAULT '',
  `user_agent` varchar(240) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_login_time` (`created_at`),
  KEY `idx_login_email` (`email`,`created_at`),
  KEY `idx_login_org` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `org_units` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `kind` varchar(24) NOT NULL DEFAULT 'department',
  `parent_id` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_unit_org` (`organization_id`,`kind`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `organizations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(200) NOT NULL,
  `slug` varchar(80) NOT NULL,
  `plan` varchar(40) NOT NULL DEFAULT 'institution',
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `country` varchar(80) NOT NULL DEFAULT '',
  `timezone` varchar(64) NOT NULL DEFAULT 'UTC',
  `locale` varchar(12) NOT NULL DEFAULT 'en',
  `seats` int(10) unsigned NOT NULL DEFAULT 10,
  `monthly_quota` int(10) unsigned NOT NULL DEFAULT 20000,
  `sent_this_month` int(10) unsigned NOT NULL DEFAULT 0,
  `quota_month` char(7) NOT NULL DEFAULT '',
  `subscription_ends` bigint(20) DEFAULT NULL,
  `postal_address` varchar(300) NOT NULL DEFAULT '',
  `settings_json` longtext DEFAULT NULL,
  `smtp_json` longtext DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `requested_plan` varchar(40) NOT NULL DEFAULT '',
  `requested_at` bigint(20) DEFAULT NULL,
  `request_note` varchar(300) NOT NULL DEFAULT '',
  `upgrade_ready` tinyint(1) NOT NULL DEFAULT 0,
  `profile_json` longtext DEFAULT NULL,
  `org_type` varchar(40) NOT NULL DEFAULT '',
  `description` varchar(500) NOT NULL DEFAULT '',
  `phone` varchar(40) NOT NULL DEFAULT '',
  `website` varchar(300) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_org_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `platform_notices` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `message` varchar(500) NOT NULL,
  `tone` varchar(16) NOT NULL DEFAULT 'info',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_by` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  `title` varchar(120) NOT NULL DEFAULT '',
  `kind` varchar(24) NOT NULL DEFAULT 'feature',
  `target_plan` varchar(40) NOT NULL DEFAULT '',
  `target_org_id` int(10) unsigned NOT NULL DEFAULT 0,
  `scheduled_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notice_active` (`active`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `product_releases` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `summary` varchar(500) NOT NULL DEFAULT '',
  `released_on` varchar(40) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `reminders` (
  `id` varchar(80) NOT NULL,
  `organization_id` int(10) unsigned NOT NULL,
  `campaign_id` varchar(80) NOT NULL,
  `delay_hours` int(10) unsigned NOT NULL DEFAULT 24,
  `condition_key` varchar(40) NOT NULL DEFAULT 'not_opened',
  `subject` varchar(300) NOT NULL DEFAULT '',
  `message` mediumtext NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `sent_count` int(10) unsigned NOT NULL DEFAULT 0,
  `due_at` bigint(20) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `delay_minutes` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_reminder_due` (`status`,`due_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `replies` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `campaign_id` varchar(80) NOT NULL DEFAULT '',
  `token` varchar(80) NOT NULL DEFAULT '',
  `from_email` varchar(190) NOT NULL DEFAULT '',
  `from_name` varchar(200) NOT NULL DEFAULT '',
  `subject` varchar(300) NOT NULL DEFAULT '',
  `body` mediumtext NOT NULL,
  `received_at` bigint(20) NOT NULL,
  `starred` tinyint(1) NOT NULL DEFAULT 0,
  `archived` tinyint(1) NOT NULL DEFAULT 0,
  `labels` varchar(200) NOT NULL DEFAULT '',
  `assigned_to` int(10) unsigned NOT NULL DEFAULT 0,
  `notes` varchar(2000) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_replies_org` (`organization_id`,`received_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `segments` (
  `id` varchar(80) NOT NULL,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(200) NOT NULL,
  `description` varchar(1000) NOT NULL DEFAULT '',
  `rules_json` longtext NOT NULL,
  `lifecycle` varchar(20) NOT NULL DEFAULT 'active',
  `trashed_at` bigint(20) DEFAULT NULL,
  `purge_after` bigint(20) DEFAULT NULL,
  `vault_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_segment_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `sending_domains` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL DEFAULT 0,
  `domain` varchar(190) NOT NULL,
  `spf` tinyint(1) NOT NULL DEFAULT 0,
  `dkim` tinyint(1) NOT NULL DEFAULT 0,
  `dmarc` tinyint(1) NOT NULL DEFAULT 0,
  `notes` varchar(300) NOT NULL DEFAULT '',
  `checked_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_domain_org` (`organization_id`,`domain`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_2fa_pending` (
  `token` varchar(80) NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `expires_at` bigint(20) NOT NULL,
  PRIMARY KEY (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_audit` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL DEFAULT 0,
  `user_id` int(10) unsigned NOT NULL DEFAULT 0,
  `action` varchar(80) NOT NULL,
  `detail` varchar(300) NOT NULL DEFAULT '',
  `ip` varchar(64) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_time` (`created_at`),
  KEY `idx_audit_org` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_login_attempts` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(190) NOT NULL,
  `ip` varchar(64) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempt` (`email`,`created_at`),
  KEY `idx_login_ip` (`ip`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_meta` (
  `meta_key` varchar(64) NOT NULL,
  `meta_value` mediumtext NOT NULL,
  PRIMARY KEY (`meta_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_notifications` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `user_id` int(10) unsigned NOT NULL DEFAULT 0,
  `kind` varchar(32) NOT NULL DEFAULT 'info',
  `title` varchar(160) NOT NULL,
  `body` varchar(500) NOT NULL DEFAULT '',
  `href` varchar(200) NOT NULL DEFAULT '',
  `read_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_note_org` (`organization_id`,`user_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_plans` (
  `id` varchar(40) NOT NULL,
  `name` varchar(80) NOT NULL,
  `sends` int(10) unsigned NOT NULL DEFAULT 2000,
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `seats` int(10) unsigned NOT NULL DEFAULT 10,
  `contacts_limit` int(10) unsigned NOT NULL DEFAULT 0,
  `blurb` varchar(300) NOT NULL DEFAULT '',
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `studio_sessions` (
  `token` varchar(80) NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `organization_id` int(10) unsigned NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `expires_at` bigint(20) NOT NULL,
  `ip` varchar(64) NOT NULL DEFAULT '',
  `user_agent` varchar(240) NOT NULL DEFAULT '',
  `last_seen` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`token`),
  KEY `idx_session_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `plan` varchar(40) NOT NULL,
  `status` varchar(20) NOT NULL,
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'USD',
  `term_days` int(10) unsigned NOT NULL DEFAULT 365,
  `note` varchar(300) NOT NULL DEFAULT '',
  `provider` varchar(20) NOT NULL DEFAULT '',
  `provider_ref` varchar(180) NOT NULL DEFAULT '',
  `started_at` bigint(20) NOT NULL,
  `ends_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sub_org` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `support_access` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `requested_by` int(10) unsigned NOT NULL DEFAULT 0,
  `decided_by` int(10) unsigned NOT NULL DEFAULT 0,
  `reason` varchar(500) NOT NULL DEFAULT '',
  `scopes` varchar(240) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'requested',
  `minutes` int(10) unsigned NOT NULL DEFAULT 30,
  `started_at` bigint(20) NOT NULL DEFAULT 0,
  `expires_at` bigint(20) NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_access_org` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `support_messages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `user_id` int(10) unsigned NOT NULL DEFAULT 0,
  `author_role` varchar(20) NOT NULL DEFAULT 'institution',
  `body` varchar(2000) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_support_org` (`organization_id`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `support_tickets` (
  `organization_id` int(10) unsigned NOT NULL,
  `subject` varchar(200) NOT NULL DEFAULT '',
  `category` varchar(40) NOT NULL DEFAULT 'general',
  `priority` varchar(16) NOT NULL DEFAULT 'normal',
  `status` varchar(16) NOT NULL DEFAULT 'open',
  `assigned_to` int(10) unsigned NOT NULL DEFAULT 0,
  `internal_notes` mediumtext DEFAULT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL DEFAULT '',
  `email` varchar(190) NOT NULL DEFAULT '',
  `organization` varchar(160) NOT NULL DEFAULT '',
  `subject` varchar(200) NOT NULL DEFAULT '',
  `message` text NOT NULL,
  `source_page` varchar(60) NOT NULL DEFAULT 'home',
  `status` varchar(20) NOT NULL DEFAULT 'new',
  `delivered_to` varchar(190) NOT NULL DEFAULT '',
  `email_sent` tinyint(1) NOT NULL DEFAULT 0,
  `email_error` varchar(300) NOT NULL DEFAULT '',
  `ip_address` varchar(64) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_contact_msg_status` (`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `templates` (
  `id` varchar(80) NOT NULL,
  `name` varchar(200) NOT NULL,
  `subject` varchar(300) NOT NULL DEFAULT '',
  `message` mediumtext NOT NULL,
  `logo_url` varchar(2000) NOT NULL DEFAULT '',
  `logo_data` mediumtext DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `organization_id` int(10) unsigned NOT NULL DEFAULT 1,
  `lifecycle` varchar(20) NOT NULL DEFAULT 'active',
  `trashed_at` bigint(20) DEFAULT NULL,
  `purge_after` bigint(20) DEFAULT NULL,
  `vault_at` bigint(20) DEFAULT NULL,
  `category` varchar(40) NOT NULL DEFAULT 'announcement',
  `is_default` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `organization_id` int(10) unsigned NOT NULL DEFAULT 1,
  `display_name` varchar(160) NOT NULL DEFAULT '',
  `role` varchar(24) NOT NULL DEFAULT 'owner',
  `locale` varchar(12) NOT NULL DEFAULT 'en',
  `auth_provider` varchar(20) NOT NULL DEFAULT 'password',
  `google_sub` varchar(64) NOT NULL DEFAULT '',
  `avatar_url` varchar(500) NOT NULL DEFAULT '',
  `last_login_at` bigint(20) DEFAULT NULL,
  `status` varchar(16) NOT NULL DEFAULT 'active',
  `invited_by` int(10) unsigned DEFAULT NULL,
  `department` varchar(120) NOT NULL DEFAULT '',
  `job_title` varchar(120) NOT NULL DEFAULT '',
  `totp_secret` varchar(64) NOT NULL DEFAULT '',
  `totp_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `must_reset` tinyint(1) NOT NULL DEFAULT 0,
  `totp_enabled_at` bigint(20) DEFAULT NULL,
  `totp_device` varchar(120) NOT NULL DEFAULT '',
  `portal_code` varchar(120) NOT NULL DEFAULT '',
  `is_test_account` tinyint(1) NOT NULL DEFAULT 0,
  `expires_at` bigint(20) DEFAULT NULL,
  `test_notes` varchar(300) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_org` (`organization_id`),
  KEY `idx_users_portal_code` (`portal_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

CREATE TABLE IF NOT EXISTS `nk_timeline` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `channel` varchar(24) NOT NULL DEFAULT 'note',
  `kind` varchar(40) NOT NULL DEFAULT 'note',
  `title` varchar(200) NOT NULL DEFAULT '',
  `body` varchar(2000) NOT NULL DEFAULT '',
  `ref_id` varchar(80) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_time_email` (`organization_id`,`email`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_links` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `related_email` varchar(190) NOT NULL,
  `relation` varchar(40) NOT NULL DEFAULT 'partner',
  `note` varchar(300) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_link_email` (`organization_id`,`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_pipelines` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `kind` varchar(40) NOT NULL DEFAULT 'sales',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_pipe_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_stages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `pipeline_id` int(10) unsigned NOT NULL,
  `name` varchar(80) NOT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_nk_stage_pipe` (`pipeline_id`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_deals` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `pipeline_id` int(10) unsigned NOT NULL,
  `stage_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `title` varchar(200) NOT NULL,
  `value_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'GHS',
  `note` varchar(500) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_deal_pipe` (`pipeline_id`,`stage_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_tasks` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `title` varchar(200) NOT NULL,
  `detail` varchar(1000) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'open',
  `source` varchar(40) NOT NULL DEFAULT 'manual',
  `due_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_task_org` (`organization_id`,`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_journeys` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(160) NOT NULL,
  `trigger_key` varchar(40) NOT NULL DEFAULT 'reengage',
  `channel` varchar(24) NOT NULL DEFAULT 'email',
  `delay_hours` int(10) unsigned NOT NULL DEFAULT 24,
  `subject` varchar(300) NOT NULL DEFAULT '',
  `message` varchar(2000) NOT NULL DEFAULT '',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_journey_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_surveys` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `title` varchar(200) NOT NULL,
  `language` varchar(12) NOT NULL DEFAULT 'en',
  `channel` varchar(24) NOT NULL DEFAULT 'link',
  `questions_json` longtext NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_survey_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_answers` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `survey_id` int(10) unsigned NOT NULL,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `score` int(11) NOT NULL DEFAULT 0,
  `answers_json` longtext NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_answer_survey` (`survey_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_invoices` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `number` varchar(40) NOT NULL DEFAULT '',
  `title` varchar(200) NOT NULL,
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'GHS',
  `method` varchar(24) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'open',
  `public_token` varchar(40) NOT NULL DEFAULT '',
  `due_at` bigint(20) DEFAULT NULL,
  `paid_at` bigint(20) DEFAULT NULL,
  `campaign_id` varchar(80) NOT NULL DEFAULT '',
  `reference` varchar(80) NOT NULL DEFAULT '',
  `note` varchar(500) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nk_invoice_token` (`public_token`),
  KEY `idx_nk_invoice_org` (`organization_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_pages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `slug` varchar(80) NOT NULL,
  `title` varchar(200) NOT NULL,
  `body` varchar(4000) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nk_page_slug` (`organization_id`,`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `studio_checkouts` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `user_id` int(10) unsigned NOT NULL DEFAULT 0,
  `plan` varchar(40) NOT NULL,
  `provider` varchar(20) NOT NULL,
  `reference` varchar(80) NOT NULL,
  `provider_ref` varchar(180) NOT NULL DEFAULT '',
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'USD',
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `note` varchar(300) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  `paid_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_checkout_ref` (`reference`),
  KEY `idx_checkout_org` (`organization_id`,`created_at`),
  KEY `idx_checkout_provider_ref` (`provider_ref`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `nk_outreach` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `channel` varchar(24) NOT NULL,
  `subject` varchar(300) NOT NULL DEFAULT '',
  `body` varchar(2000) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'logged',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_out_org` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

