-- Campaign Studio / Nkabom CRM full database bootstrap (MariaDB / MySQL 8+)
-- Complete 71-table schema + default plans, releases, and automation flows (no secrets or user credentials).
-- Local XAMPP database: tha_campaign_studio  |  Live cPanel database: techhub_crm

SET NAMES utf8mb4;
SET TIME_ZONE = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';

CREATE DATABASE IF NOT EXISTS `tha_campaign_studio`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `tha_campaign_studio`;

-- Table structure for `app_settings`
CREATE TABLE IF NOT EXISTS `app_settings` (
  `scope` varchar(32) NOT NULL,
  `payload` longtext NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`scope`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `campaign_recipients`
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
  `clicked_at` bigint(20) DEFAULT NULL,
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

-- Table structure for `campaigns`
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

-- Table structure for `click_events`
CREATE TABLE IF NOT EXISTS `click_events` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `token` varchar(80) NOT NULL,
  `url` varchar(2000) NOT NULL,
  `clicked_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_click_token` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `contact_messages`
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

-- Table structure for `contacts`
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
  `phone` varchar(40) NOT NULL DEFAULT '',
  `company` varchar(160) NOT NULL DEFAULT '',
  `preferred_channel` varchar(24) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_contact_org_email` (`organization_id`,`email`),
  KEY `idx_contact_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `delivery_tokens`
CREATE TABLE IF NOT EXISTS `delivery_tokens` (
  `token` varchar(80) NOT NULL,
  `email` varchar(190) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`token`),
  KEY `idx_delivery_tokens_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `email_clicks`
CREATE TABLE IF NOT EXISTS `email_clicks` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `token` varchar(80) NOT NULL,
  `url_hash` char(40) NOT NULL,
  `url` varchar(2000) NOT NULL,
  `first_clicked_at` bigint(20) NOT NULL,
  `last_clicked_at` bigint(20) NOT NULL,
  `click_count` int(10) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_email_click` (`token`,`url_hash`),
  KEY `idx_email_clicks_token` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `email_opens`
CREATE TABLE IF NOT EXISTS `email_opens` (
  `token` varchar(80) NOT NULL,
  `first_opened_at` bigint(20) NOT NULL,
  `last_opened_at` bigint(20) NOT NULL,
  `open_count` int(10) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `event_people`
CREATE TABLE IF NOT EXISTS `event_people` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `event_id` varchar(80) NOT NULL,
  `name` varchar(200) NOT NULL DEFAULT '',
  `email` varchar(190) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_event_person` (`event_id`,`email`),
  CONSTRAINT `fk_event_people_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `events`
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

-- Table structure for `global_suppressions`
CREATE TABLE IF NOT EXISTS `global_suppressions` (
  `email` varchar(190) NOT NULL,
  `reason` varchar(80) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `login_events`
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

-- Table structure for `nk_answers`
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

-- Table structure for `nk_deals`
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

-- Table structure for `nk_invoices`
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

-- Table structure for `nk_journeys`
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

-- Table structure for `nk_links`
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

-- Table structure for `nk_outreach`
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

-- Table structure for `nk_pages`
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

-- Table structure for `nk_pipelines`
CREATE TABLE IF NOT EXISTS `nk_pipelines` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `kind` varchar(40) NOT NULL DEFAULT 'sales',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_pipe_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `nk_stages`
CREATE TABLE IF NOT EXISTS `nk_stages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `pipeline_id` int(10) unsigned NOT NULL,
  `name` varchar(80) NOT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_nk_stage_pipe` (`pipeline_id`,`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `nk_surveys`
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

-- Table structure for `nk_tasks`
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

-- Table structure for `nk_timeline`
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

-- Table structure for `org_units`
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

-- Table structure for `organizations`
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
  `profile_json` longtext DEFAULT NULL,
  `org_type` varchar(40) NOT NULL DEFAULT '',
  `description` varchar(500) NOT NULL DEFAULT '',
  `phone` varchar(40) NOT NULL DEFAULT '',
  `website` varchar(300) NOT NULL DEFAULT '',
  `upgrade_ready` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_org_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `platform_notices`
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

-- Table structure for `product_releases`
CREATE TABLE IF NOT EXISTS `product_releases` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `summary` varchar(500) NOT NULL DEFAULT '',
  `released_on` varchar(40) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `reminders`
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

-- Table structure for `replies`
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
  `status` varchar(20) NOT NULL DEFAULT 'open',
  PRIMARY KEY (`id`),
  KEY `idx_replies_org` (`organization_id`,`received_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `scheduled_campaigns`
CREATE TABLE IF NOT EXISTS `scheduled_campaigns` (
  `id` varchar(80) NOT NULL,
  `scheduled_at` bigint(20) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  `started_at` bigint(20) DEFAULT NULL,
  `finished_at` bigint(20) DEFAULT NULL,
  `event_name` varchar(200) NOT NULL DEFAULT '',
  `subject` varchar(300) NOT NULL DEFAULT '',
  `recipient_count` int(10) unsigned NOT NULL DEFAULT 0,
  `success_count` int(10) unsigned NOT NULL DEFAULT 0,
  `failed_count` int(10) unsigned NOT NULL DEFAULT 0,
  `error_message` varchar(1000) NOT NULL DEFAULT '',
  `history_id` varchar(80) NOT NULL DEFAULT '',
  `payload` longtext NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_scheduled_due` (`status`,`scheduled_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `segments`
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

-- Table structure for `sending_domains`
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

-- Table structure for `studio_2fa_pending`
CREATE TABLE IF NOT EXISTS `studio_2fa_pending` (
  `token` varchar(80) NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `expires_at` bigint(20) NOT NULL,
  PRIMARY KEY (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `studio_audit`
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

-- Table structure for `studio_checkouts`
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

-- Table structure for `studio_live`
CREATE TABLE IF NOT EXISTS `studio_live` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `topic` varchar(24) NOT NULL,
  `organization_id` int(11) NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_live_org` (`organization_id`,`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Table structure for `studio_login_attempts`
CREATE TABLE IF NOT EXISTS `studio_login_attempts` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(190) NOT NULL,
  `ip` varchar(64) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempt` (`email`,`created_at`),
  KEY `idx_login_ip` (`ip`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `studio_meta`
CREATE TABLE IF NOT EXISTS `studio_meta` (
  `meta_key` varchar(64) NOT NULL,
  `meta_value` mediumtext NOT NULL,
  PRIMARY KEY (`meta_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `studio_notifications`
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

-- Table structure for `studio_plans`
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

-- Table structure for `studio_sessions`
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

-- Table structure for `subscriptions`
CREATE TABLE IF NOT EXISTS `subscriptions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `plan` varchar(40) NOT NULL,
  `status` varchar(20) NOT NULL,
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'USD',
  `term_days` int(10) unsigned NOT NULL DEFAULT 365,
  `note` varchar(300) NOT NULL DEFAULT '',
  `started_at` bigint(20) NOT NULL,
  `ends_at` bigint(20) DEFAULT NULL,
  `created_at` bigint(20) NOT NULL,
  `provider` varchar(20) NOT NULL DEFAULT '',
  `provider_ref` varchar(180) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_sub_org` (`organization_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `support_access`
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

-- Table structure for `support_messages`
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

-- Table structure for `support_tickets`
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

-- Table structure for `sx_api_keys`
CREATE TABLE IF NOT EXISTS `sx_api_keys` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `label` varchar(120) NOT NULL,
  `token_prefix` varchar(16) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `revoked` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  `last_used_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_key_hash` (`token_hash`),
  KEY `idx_sx_key_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_approvals`
CREATE TABLE IF NOT EXISTS `sx_approvals` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `kind` varchar(40) NOT NULL,
  `ref_id` varchar(80) NOT NULL DEFAULT '',
  `title` varchar(200) NOT NULL,
  `assignee_role` varchar(40) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `note` varchar(500) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  `decided_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_appr_org` (`organization_id`,`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_attendance`
CREATE TABLE IF NOT EXISTS `sx_attendance` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `registration_id` int(10) unsigned NOT NULL,
  `session_id` int(10) unsigned NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_attend` (`registration_id`,`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_brand`
CREATE TABLE IF NOT EXISTS `sx_brand` (
  `organization_id` int(10) unsigned NOT NULL,
  `public_name` varchar(200) NOT NULL DEFAULT '',
  `accent` varchar(20) NOT NULL DEFAULT '#0f6b4c',
  `sms_url` varchar(300) NOT NULL DEFAULT '',
  `whatsapp_url` varchar(300) NOT NULL DEFAULT '',
  `approval_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `quiet_start` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `quiet_end` tinyint(3) unsigned NOT NULL DEFAULT 0,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_custom_fields`
CREATE TABLE IF NOT EXISTS `sx_custom_fields` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `label` varchar(120) NOT NULL,
  `key_name` varchar(40) NOT NULL,
  `field_type` varchar(20) NOT NULL DEFAULT 'text',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_field` (`organization_id`,`key_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_custom_values`
CREATE TABLE IF NOT EXISTS `sx_custom_values` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `field_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `value` varchar(500) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_value` (`field_id`,`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_documents`
CREATE TABLE IF NOT EXISTS `sx_documents` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `program_id` int(10) unsigned NOT NULL DEFAULT 0,
  `title` varchar(200) NOT NULL,
  `body` varchar(4000) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'draft',
  `created_at` bigint(20) NOT NULL,
  `signed_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_doc_org` (`organization_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_flow_runs`
CREATE TABLE IF NOT EXISTS `sx_flow_runs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `flow_id` int(10) unsigned NOT NULL,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `node_key` varchar(40) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `next_at` bigint(20) NOT NULL DEFAULT 0,
  `context_json` longtext NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_run_due` (`organization_id`,`status`,`next_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_flows`
CREATE TABLE IF NOT EXISTS `sx_flows` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(160) NOT NULL,
  `trigger_key` varchar(40) NOT NULL,
  `definition_json` longtext NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_flow_org` (`organization_id`,`trigger_key`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_forms`
CREATE TABLE IF NOT EXISTS `sx_forms` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `title` varchar(200) NOT NULL,
  `public_token` varchar(40) NOT NULL,
  `schema_json` longtext NOT NULL,
  `requires_approval` tinyint(1) NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_form_token` (`public_token`),
  KEY `idx_sx_form_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_memberships`
CREATE TABLE IF NOT EXISTS `sx_memberships` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `plan_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `public_token` varchar(40) NOT NULL,
  `started_at` bigint(20) NOT NULL,
  `renews_at` bigint(20) NOT NULL DEFAULT 0,
  `last_paid_at` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_member_token` (`public_token`),
  UNIQUE KEY `uq_sx_member_plan` (`plan_id`,`email`),
  KEY `idx_sx_member_org` (`organization_id`,`status`,`renews_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_messages`
CREATE TABLE IF NOT EXISTS `sx_messages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `channel` varchar(24) NOT NULL,
  `direction` varchar(8) NOT NULL DEFAULT 'out',
  `subject` varchar(300) NOT NULL DEFAULT '',
  `body` varchar(2000) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'logged',
  `assignee` varchar(190) NOT NULL DEFAULT '',
  `send_after` bigint(20) NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_msg_org` (`organization_id`,`created_at`),
  KEY `idx_sx_msg_hold` (`organization_id`,`status`,`send_after`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_plans`
CREATE TABLE IF NOT EXISTS `sx_plans` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(160) NOT NULL,
  `benefits` varchar(1000) NOT NULL DEFAULT '',
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'GHS',
  `interval_days` int(10) unsigned NOT NULL DEFAULT 30,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_plan_org` (`organization_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_programs`
CREATE TABLE IF NOT EXISTS `sx_programs` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(200) NOT NULL,
  `summary` varchar(2000) NOT NULL DEFAULT '',
  `venue` varchar(200) NOT NULL DEFAULT '',
  `starts_at` bigint(20) NOT NULL DEFAULT 0,
  `ends_at` bigint(20) NOT NULL DEFAULT 0,
  `capacity` int(10) unsigned NOT NULL DEFAULT 0,
  `price_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'GHS',
  `status` varchar(20) NOT NULL DEFAULT 'draft',
  `public_token` varchar(40) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_program_token` (`public_token`),
  KEY `idx_sx_program_org` (`organization_id`,`starts_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_registrations`
CREATE TABLE IF NOT EXISTS `sx_registrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `program_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `name` varchar(200) NOT NULL DEFAULT '',
  `phone` varchar(40) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'applied',
  `ticket_code` varchar(40) NOT NULL,
  `paid` tinyint(1) NOT NULL DEFAULT 0,
  `amount_cents` int(10) unsigned NOT NULL DEFAULT 0,
  `invoice_token` varchar(40) NOT NULL DEFAULT '',
  `checked_in_at` bigint(20) DEFAULT NULL,
  `certificate_token` varchar(40) NOT NULL DEFAULT '',
  `note` varchar(500) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_reg_ticket` (`ticket_code`),
  UNIQUE KEY `uq_sx_reg_person` (`program_id`,`email`),
  KEY `idx_sx_reg_org` (`organization_id`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_roles`
CREATE TABLE IF NOT EXISTS `sx_roles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `role_key` varchar(40) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_role` (`organization_id`,`email`,`role_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_sessions`
CREATE TABLE IF NOT EXISTS `sx_sessions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `program_id` int(10) unsigned NOT NULL,
  `name` varchar(160) NOT NULL,
  `room` varchar(120) NOT NULL DEFAULT '',
  `starts_at` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_sx_session_program` (`program_id`,`starts_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_signals`
CREATE TABLE IF NOT EXISTS `sx_signals` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `kind` varchar(40) NOT NULL,
  `score` int(11) NOT NULL DEFAULT 0,
  `title` varchar(200) NOT NULL,
  `detail` varchar(500) NOT NULL DEFAULT '',
  `status` varchar(20) NOT NULL DEFAULT 'open',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_signal_org` (`organization_id`,`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_submissions`
CREATE TABLE IF NOT EXISTS `sx_submissions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `form_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `answers_json` longtext NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'received',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_sub_org` (`organization_id`,`status`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_webhook_log`
CREATE TABLE IF NOT EXISTS `sx_webhook_log` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `webhook_id` int(10) unsigned NOT NULL,
  `event_key` varchar(40) NOT NULL,
  `status_code` int(11) NOT NULL DEFAULT 0,
  `detail` varchar(300) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_hook_log` (`webhook_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `sx_webhooks`
CREATE TABLE IF NOT EXISTS `sx_webhooks` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `url` varchar(300) NOT NULL,
  `events` varchar(300) NOT NULL DEFAULT '',
  `secret` varchar(64) NOT NULL DEFAULT '',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_hook_org` (`organization_id`,`active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `templates`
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

-- Table structure for `unsubscribes`
CREATE TABLE IF NOT EXISTS `unsubscribes` (
  `email` varchar(190) NOT NULL,
  `token` varchar(80) NOT NULL DEFAULT '',
  `unsubscribed_at` bigint(20) NOT NULL,
  `source` varchar(40) NOT NULL DEFAULT 'link',
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Table structure for `users`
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

-- Default platform configuration (no SMTP or payment secrets)
INSERT IGNORE INTO `app_settings` (`scope`, `payload`, `updated_at`) VALUES ('config', '{"repliesEnabled":true,"sendMode":"immediate","batchSize":1,"batchIntervalMinutes":1,"openTrackUrl":"https://crm.techhubafrica.org/track.php"}', 1798543361295);

-- Default seed rows for `studio_plans`
INSERT IGNORE INTO `studio_plans` (`id`, `name`, `sends`, `amount_cents`, `seats`, `contacts_limit`, `blurb`, `sort_order`, `active`) VALUES ('campus', 'Nkabom Enterprise', '20000', '24000', '40', '20000', 'Multi-branch workflows, advanced security, API access, and onboarding for institutions.', '3', '1');
INSERT IGNORE INTO `studio_plans` (`id`, `name`, `sends`, `amount_cents`, `seats`, `contacts_limit`, `blurb`, `sort_order`, `active`) VALUES ('free', 'Free', '500', '0', '3', '500', 'A 14-day workspace to organize contacts and see the relationship timeline.', '0', '1');
INSERT IGNORE INTO `studio_plans` (`id`, `name`, `sends`, `amount_cents`, `seats`, `contacts_limit`, `blurb`, `sort_order`, `active`) VALUES ('global', 'Government', '100000', '96000', '100', '100000', 'Enterprise workspace for government, universities, and large networks.', '4', '1');
INSERT IGNORE INTO `studio_plans` (`id`, `name`, `sends`, `amount_cents`, `seats`, `contacts_limit`, `blurb`, `sort_order`, `active`) VALUES ('institution', 'Nkabom Growth', '8000', '12000', '15', '8000', 'Automation, events, payments, the assistant, and live dashboards. The plan most teams should use.', '2', '1');
INSERT IGNORE INTO `studio_plans` (`id`, `name`, `sends`, `amount_cents`, `seats`, `contacts_limit`, `blurb`, `sort_order`, `active`) VALUES ('starter', 'Nkabom Starter', '2000', '4900', '5', '2000', 'Contacts, pipelines, WhatsApp and SMS logging, surveys, and basic reporting.', '1', '1');

-- Default seed rows for `product_releases`
INSERT IGNORE INTO `product_releases` (`id`, `title`, `summary`, `released_on`, `created_at`) VALUES ('1', 'Help center and system status', 'Each organization can see whether Campaign Studio is operational and follow short guides without waiting on Tech Hub Africa.', 'October 2026', '1793388747024');
INSERT IGNORE INTO `product_releases` (`id`, `title`, `summary`, `released_on`, `created_at`) VALUES ('2', 'Notification center', 'Quota, trial, domain, and support events show in the bell at the top of the workspace.', 'October 2026', '1793388747024');
INSERT IGNORE INTO `product_releases` (`id`, `title`, `summary`, `released_on`, `created_at`) VALUES ('3', 'Temporary support access', 'Support asks before entering a workspace. The organization chooses the scopes, the time limit, and can revoke access.', 'October 2026', '1793388747024');
INSERT IGNORE INTO `product_releases` (`id`, `title`, `summary`, `released_on`, `created_at`) VALUES ('4', 'Organization audit log', 'Owners and admins can see who changed the workspace. Passwords are never written to the log.', 'October 2026', '1793388747024');

-- Default seed rows for `sx_flows`
INSERT IGNORE INTO `sx_flows` (`id`, `organization_id`, `name`, `trigger_key`, `definition_json`, `active`, `created_at`) VALUES ('1', '1', 'Unpaid registration follow-up', 'registered_unpaid', '[{"key":"start","type":"trigger","trigger":"registered_unpaid","next":"wait"},{"key":"wait","type":"wait","hours":72,"next":"check"},{"key":"check","type":"branch","if":"unpaid","yes":"remind","no":"thanks"},{"key":"remind","type":"message","channel":"email","subject":"Your seat for {{program}} is still open","body":"Hello {{name}}, your ticket {{ticket}} is waiting on payment. Reply if you need a different time.","next":"task"},{"key":"task","type":"task","title":"Call {{name}} about {{program}}","next":"stop"},{"key":"thanks","type":"message","channel":"email","subject":"You are confirmed for {{program}}","body":"Hello {{name}}, payment is in. Your ticket is {{ticket}}.","next":"stop"},{"key":"stop","type":"stop"}]', '1', '1796089148379');
INSERT IGNORE INTO `sx_flows` (`id`, `organization_id`, `name`, `trigger_key`, `definition_json`, `active`, `created_at`) VALUES ('2', '1', 'Check-in welcome', 'checked_in', '[{"key":"start","type":"trigger","trigger":"checked_in","next":"hello"},{"key":"hello","type":"message","channel":"email","subject":"Welcome to {{program}}","body":"Hello {{name}}, you are checked in. Keep ticket {{ticket}} for your certificate.","next":"stop"},{"key":"stop","type":"stop"}]', '1', '1796089148379');
INSERT IGNORE INTO `sx_flows` (`id`, `organization_id`, `name`, `trigger_key`, `definition_json`, `active`, `created_at`) VALUES ('3', '1', 'Membership renewal', 'membership_expiring', '[{"key":"start","type":"trigger","trigger":"membership_expiring","next":"note"},{"key":"note","type":"message","channel":"email","subject":"Your membership renews soon","body":"Hello {{name}}, your {{program}} membership is due. The office can take MTN MoMo, Telecel Cash, AirtelTigo Money, card, or bank transfer.","next":"task"},{"key":"task","type":"task","title":"Renew membership for {{name}}","next":"stop"},{"key":"stop","type":"stop"}]', '1', '1796089148379');

SET FOREIGN_KEY_CHECKS = 1;
