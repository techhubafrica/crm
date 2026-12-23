-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Linux (x86_64)
--
-- Host: localhost    Database: tha_campaign_studio
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `tha_campaign_studio`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `tha_campaign_studio` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `tha_campaign_studio`;

--
-- Table structure for table `app_settings`
--

DROP TABLE IF EXISTS `app_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `app_settings` (
  `scope` varchar(32) NOT NULL,
  `payload` longtext NOT NULL,
  `updated_at` bigint(20) NOT NULL,
  PRIMARY KEY (`scope`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `app_settings`
--

LOCK TABLES `app_settings` WRITE;
/*!40000 ALTER TABLE `app_settings` DISABLE KEYS */;
INSERT INTO `app_settings` VALUES ('config','{\"repliesEnabled\":true,\"sendMode\":\"immediate\",\"batchSize\":1,\"batchIntervalMinutes\":1,\"updatedAt\":1796151161490,\"openTrackUrl\":\"https://induced-fellowship-thy-merry.trycloudflare.com/track.php\"}',1796151161490),('smtp','{\"host\":\"smtp-relay.brevo.com\",\"port\":587,\"encryption\":\"tls\",\"username\":\"bf876d001@smtp-brevo.com\",\"password\":\"\",\"updatedAt\":1792703799483}',1792703799483);
/*!40000 ALTER TABLE `app_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `campaign_recipients`
--

DROP TABLE IF EXISTS `campaign_recipients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `campaign_recipients` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `campaign_recipients`
--

LOCK TABLES `campaign_recipients` WRITE;
/*!40000 ALTER TABLE `campaign_recipients` DISABLE KEYS */;
/*!40000 ALTER TABLE `campaign_recipients` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `campaigns`
--

DROP TABLE IF EXISTS `campaigns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `campaigns` (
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

--
-- Dumping data for table `campaigns`
--

LOCK TABLES `campaigns` WRITE;
/*!40000 ALTER TABLE `campaigns` DISABLE KEYS */;
/*!40000 ALTER TABLE `campaigns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `click_events`
--

DROP TABLE IF EXISTS `click_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `click_events` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `token` varchar(80) NOT NULL,
  `url` varchar(2000) NOT NULL,
  `clicked_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_click_token` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `click_events`
--

LOCK TABLES `click_events` WRITE;
/*!40000 ALTER TABLE `click_events` DISABLE KEYS */;
/*!40000 ALTER TABLE `click_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contact_messages`
--

DROP TABLE IF EXISTS `contact_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `contact_messages` (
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

--
-- Dumping data for table `contact_messages`
--

LOCK TABLES `contact_messages` WRITE;
/*!40000 ALTER TABLE `contact_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `contact_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contacts`
--

DROP TABLE IF EXISTS `contacts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `contacts` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contacts`
--

LOCK TABLES `contacts` WRITE;
/*!40000 ALTER TABLE `contacts` DISABLE KEYS */;
/*!40000 ALTER TABLE `contacts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `delivery_tokens`
--

DROP TABLE IF EXISTS `delivery_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `delivery_tokens` (
  `token` varchar(80) NOT NULL,
  `email` varchar(190) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`token`),
  KEY `idx_delivery_tokens_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `delivery_tokens`
--

LOCK TABLES `delivery_tokens` WRITE;
/*!40000 ALTER TABLE `delivery_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `delivery_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `email_clicks`
--

DROP TABLE IF EXISTS `email_clicks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `email_clicks` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_clicks`
--

LOCK TABLES `email_clicks` WRITE;
/*!40000 ALTER TABLE `email_clicks` DISABLE KEYS */;
/*!40000 ALTER TABLE `email_clicks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `email_opens`
--

DROP TABLE IF EXISTS `email_opens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `email_opens` (
  `token` varchar(80) NOT NULL,
  `first_opened_at` bigint(20) NOT NULL,
  `last_opened_at` bigint(20) NOT NULL,
  `open_count` int(10) unsigned NOT NULL DEFAULT 1,
  PRIMARY KEY (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_opens`
--

LOCK TABLES `email_opens` WRITE;
/*!40000 ALTER TABLE `email_opens` DISABLE KEYS */;
/*!40000 ALTER TABLE `email_opens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `event_people`
--

DROP TABLE IF EXISTS `event_people`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `event_people` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `event_id` varchar(80) NOT NULL,
  `name` varchar(200) NOT NULL DEFAULT '',
  `email` varchar(190) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_event_person` (`event_id`,`email`),
  CONSTRAINT `fk_event_people_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `event_people`
--

LOCK TABLES `event_people` WRITE;
/*!40000 ALTER TABLE `event_people` DISABLE KEYS */;
/*!40000 ALTER TABLE `event_people` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `events` (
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

--
-- Dumping data for table `events`
--

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `global_suppressions`
--

DROP TABLE IF EXISTS `global_suppressions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `global_suppressions` (
  `email` varchar(190) NOT NULL,
  `reason` varchar(80) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `global_suppressions`
--

LOCK TABLES `global_suppressions` WRITE;
/*!40000 ALTER TABLE `global_suppressions` DISABLE KEYS */;
/*!40000 ALTER TABLE `global_suppressions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `login_events`
--

DROP TABLE IF EXISTS `login_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `login_events` (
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
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `login_events`
--

LOCK TABLES `login_events` WRITE;
/*!40000 ALTER TABLE `login_events` DISABLE KEYS */;
INSERT INTO `login_events` VALUES (1,0,'samfine@gmail.com',0,'failed','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796140694556),(2,0,'samfine@gmail.com',0,'failed','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796140703765),(3,1,'events@techhubafrica.org',1,'success','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796140726612),(4,1,'events@techhubafrica.org',1,'success','127.0.0.1','curl/8.5.0',1796140897761),(5,1,'events@techhubafrica.org',1,'success','127.0.0.1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.31.15 Chrome/150.0.7871.250 Electron/43.8.9 Safari/537.36',1796140924785),(6,9,'samfine278@gmail.com',6,'failed','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796141315267),(7,9,'samfine278@gmail.com',6,'google','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796141344805),(8,9,'samfine278@gmail.com',6,'google','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796150031120),(9,9,'samfine278@gmail.com',6,'google','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796150375908),(10,1,'events@techhubafrica.org',1,'success','::1','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',1796151004128);
/*!40000 ALTER TABLE `login_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_answers`
--

DROP TABLE IF EXISTS `nk_answers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_answers` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `survey_id` int(10) unsigned NOT NULL,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `score` int(11) NOT NULL DEFAULT 0,
  `answers_json` longtext NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_answer_survey` (`survey_id`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_answers`
--

LOCK TABLES `nk_answers` WRITE;
/*!40000 ALTER TABLE `nk_answers` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_answers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_deals`
--

DROP TABLE IF EXISTS `nk_deals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_deals` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_deals`
--

LOCK TABLES `nk_deals` WRITE;
/*!40000 ALTER TABLE `nk_deals` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_deals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_invoices`
--

DROP TABLE IF EXISTS `nk_invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_invoices` (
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
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_invoices`
--

LOCK TABLES `nk_invoices` WRITE;
/*!40000 ALTER TABLE `nk_invoices` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_journeys`
--

DROP TABLE IF EXISTS `nk_journeys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_journeys` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_journeys`
--

LOCK TABLES `nk_journeys` WRITE;
/*!40000 ALTER TABLE `nk_journeys` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_journeys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_links`
--

DROP TABLE IF EXISTS `nk_links`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_links` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `related_email` varchar(190) NOT NULL,
  `relation` varchar(40) NOT NULL DEFAULT 'partner',
  `note` varchar(300) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_link_email` (`organization_id`,`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_links`
--

LOCK TABLES `nk_links` WRITE;
/*!40000 ALTER TABLE `nk_links` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_links` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_outreach`
--

DROP TABLE IF EXISTS `nk_outreach`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_outreach` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_outreach`
--

LOCK TABLES `nk_outreach` WRITE;
/*!40000 ALTER TABLE `nk_outreach` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_outreach` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_pages`
--

DROP TABLE IF EXISTS `nk_pages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_pages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `slug` varchar(80) NOT NULL,
  `title` varchar(200) NOT NULL,
  `body` varchar(4000) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_nk_page_slug` (`organization_id`,`slug`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_pages`
--

LOCK TABLES `nk_pages` WRITE;
/*!40000 ALTER TABLE `nk_pages` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_pages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_pipelines`
--

DROP TABLE IF EXISTS `nk_pipelines`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_pipelines` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(120) NOT NULL,
  `kind` varchar(40) NOT NULL DEFAULT 'sales',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_nk_pipe_org` (`organization_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_pipelines`
--

LOCK TABLES `nk_pipelines` WRITE;
/*!40000 ALTER TABLE `nk_pipelines` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_pipelines` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_stages`
--

DROP TABLE IF EXISTS `nk_stages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_stages` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `pipeline_id` int(10) unsigned NOT NULL,
  `name` varchar(80) NOT NULL,
  `sort_order` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_nk_stage_pipe` (`pipeline_id`,`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_stages`
--

LOCK TABLES `nk_stages` WRITE;
/*!40000 ALTER TABLE `nk_stages` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_stages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_surveys`
--

DROP TABLE IF EXISTS `nk_surveys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_surveys` (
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_surveys`
--

LOCK TABLES `nk_surveys` WRITE;
/*!40000 ALTER TABLE `nk_surveys` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_surveys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_tasks`
--

DROP TABLE IF EXISTS `nk_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_tasks` (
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
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_tasks`
--

LOCK TABLES `nk_tasks` WRITE;
/*!40000 ALTER TABLE `nk_tasks` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nk_timeline`
--

DROP TABLE IF EXISTS `nk_timeline`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `nk_timeline` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nk_timeline`
--

LOCK TABLES `nk_timeline` WRITE;
/*!40000 ALTER TABLE `nk_timeline` DISABLE KEYS */;
/*!40000 ALTER TABLE `nk_timeline` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `org_units`
--

DROP TABLE IF EXISTS `org_units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `org_units` (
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

--
-- Dumping data for table `org_units`
--

LOCK TABLES `org_units` WRITE;
/*!40000 ALTER TABLE `org_units` DISABLE KEYS */;
/*!40000 ALTER TABLE `org_units` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `organizations`
--

DROP TABLE IF EXISTS `organizations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `organizations` (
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
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `organizations`
--

LOCK TABLES `organizations` WRITE;
/*!40000 ALTER TABLE `organizations` DISABLE KEYS */;
INSERT INTO `organizations` VALUES (1,'Tech Hub Africa','tech-hub-africa','global','active','Ghana','Africa/Accra','en',25,100000,0,'2026-12',NULL,'','{\"repliesEnabled\":true,\"sendMode\":\"immediate\",\"batchSize\":1,\"batchIntervalMinutes\":1,\"updatedAt\":1796151161490,\"openTrackUrl\":\"https://induced-fellowship-thy-merry.trycloudflare.com/track.php\"}',NULL,1793112064342,1796151161497,'',NULL,'','{\"fromName\":\"Tech Hub Africa\",\"fromEmail\":\"events@techhubafrica.org\",\"replyTo\":\"events@techhubafrica.org\",\"logoVersion\":1793260214511}','','','','',0),(6,'University of Energy and Natural Resources','university-of-energy-and-natural-resources','starter','trialing','Ghana','Africa/Accra','en',10,500,0,'',1797350891742,'Plot 4 Block K Lowcost - Konongo','{\"updatedAt\":1796147045897,\"openTrackUrl\":\"https://scripting-licenses-lisa-reduced.trycloudflare.com/track.php\",\"repliesEnabled\":true,\"sendMode\":\"immediate\",\"batchSize\":1,\"batchIntervalMinutes\":1}',NULL,1796141285690,1796147045897,'',NULL,'',NULL,'','','','',0);
/*!40000 ALTER TABLE `organizations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `platform_notices`
--

DROP TABLE IF EXISTS `platform_notices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `platform_notices` (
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

--
-- Dumping data for table `platform_notices`
--

LOCK TABLES `platform_notices` WRITE;
/*!40000 ALTER TABLE `platform_notices` DISABLE KEYS */;
/*!40000 ALTER TABLE `platform_notices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_releases`
--

DROP TABLE IF EXISTS `product_releases`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `product_releases` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(160) NOT NULL,
  `summary` varchar(500) NOT NULL DEFAULT '',
  `released_on` varchar(40) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_releases`
--

LOCK TABLES `product_releases` WRITE;
/*!40000 ALTER TABLE `product_releases` DISABLE KEYS */;
INSERT INTO `product_releases` VALUES (1,'Help center and system status','Each organization can see whether Campaign Studio is operational and follow short guides without waiting on Tech Hub Africa.','October 2026',1793388747024),(2,'Notification center','Quota, trial, domain, and support events show in the bell at the top of the workspace.','October 2026',1793388747024),(3,'Temporary support access','Support asks before entering a workspace. The organization chooses the scopes, the time limit, and can revoke access.','October 2026',1793388747024),(4,'Organization audit log','Owners and admins can see who changed the workspace. Passwords are never written to the log.','October 2026',1793388747024);
/*!40000 ALTER TABLE `product_releases` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reminders`
--

DROP TABLE IF EXISTS `reminders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reminders` (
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

--
-- Dumping data for table `reminders`
--

LOCK TABLES `reminders` WRITE;
/*!40000 ALTER TABLE `reminders` DISABLE KEYS */;
/*!40000 ALTER TABLE `reminders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `replies`
--

DROP TABLE IF EXISTS `replies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `replies` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `replies`
--

LOCK TABLES `replies` WRITE;
/*!40000 ALTER TABLE `replies` DISABLE KEYS */;
/*!40000 ALTER TABLE `replies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `scheduled_campaigns`
--

DROP TABLE IF EXISTS `scheduled_campaigns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `scheduled_campaigns` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `scheduled_campaigns`
--

LOCK TABLES `scheduled_campaigns` WRITE;
/*!40000 ALTER TABLE `scheduled_campaigns` DISABLE KEYS */;
/*!40000 ALTER TABLE `scheduled_campaigns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `segments`
--

DROP TABLE IF EXISTS `segments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `segments` (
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

--
-- Dumping data for table `segments`
--

LOCK TABLES `segments` WRITE;
/*!40000 ALTER TABLE `segments` DISABLE KEYS */;
/*!40000 ALTER TABLE `segments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sending_domains`
--

DROP TABLE IF EXISTS `sending_domains`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sending_domains` (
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

--
-- Dumping data for table `sending_domains`
--

LOCK TABLES `sending_domains` WRITE;
/*!40000 ALTER TABLE `sending_domains` DISABLE KEYS */;
/*!40000 ALTER TABLE `sending_domains` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studio_audit`
--

DROP TABLE IF EXISTS `studio_audit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_audit` (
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
) ENGINE=InnoDB AUTO_INCREMENT=28 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studio_audit`
--

LOCK TABLES `studio_audit` WRITE;
/*!40000 ALTER TABLE `studio_audit` DISABLE KEYS */;
INSERT INTO `studio_audit` VALUES (1,1,0,'login.failed','samfine@gmail.com','::1',1796140694562),(2,1,0,'login.failed','samfine@gmail.com','::1',1796140703780),(3,1,1,'login','events@techhubafrica.org','::1',1796140726601),(4,1,1,'institution.create','Delete Probe','127.0.0.1',1796140865366),(5,1,1,'team.remove','delete-probe-1796140865@example.com','127.0.0.1',1796140865404),(6,1,1,'institution.delete','Delete Probe','127.0.0.1',1796140865447),(7,1,1,'login','events@techhubafrica.org','127.0.0.1',1796140897748),(8,1,1,'login','events@techhubafrica.org','127.0.0.1',1796140924776),(9,1,1,'institution.create','Delete Probe','127.0.0.1',1796141046436),(10,1,1,'platform.user.create','member-1796141046@example.com as member in Delete Probe','127.0.0.1',1796141046560),(11,1,1,'team.remove','member-1796141046@example.com','127.0.0.1',1796141046581),(12,1,1,'institution.delete','Delete Probe','127.0.0.1',1796141046663),(13,1,1,'institution.create','Delete Probe','127.0.0.1',1796141100244),(14,1,1,'platform.user.create','member-1796141100@example.com as member in Delete Probe','127.0.0.1',1796141100350),(15,1,1,'team.remove','member-1796141100@example.com','127.0.0.1',1796141100372),(16,1,1,'institution.delete','Delete Probe','127.0.0.1',1796141100441),(17,1,1,'institution.create','Harbor Test','127.0.0.1',1796141161342),(18,1,1,'institution.delete','Harbor Test','127.0.0.1',1796141171720),(19,1,1,'platform.user.create','ama-test@example.com as member in Tech Hub Africa','127.0.0.1',1796141205838),(20,1,1,'team.remove','ama-test@example.com','127.0.0.1',1796141214565),(21,1,0,'login.failed','samfine278@gmail.com','::1',1796141315272),(22,6,9,'login.google','samfine278@gmail.com','::1',1796141344793),(23,6,9,'login.google','samfine278@gmail.com','::1',1796150031103),(24,6,9,'logout','Signed out','::1',1796150230843),(25,6,9,'login.google','samfine278@gmail.com','::1',1796150375892),(26,1,1,'login','events@techhubafrica.org','::1',1796151004117),(27,6,9,'logout','Signed out','::1',1796151269469);
/*!40000 ALTER TABLE `studio_audit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studio_checkouts`
--

DROP TABLE IF EXISTS `studio_checkouts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_checkouts` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studio_checkouts`
--

LOCK TABLES `studio_checkouts` WRITE;
/*!40000 ALTER TABLE `studio_checkouts` DISABLE KEYS */;
/*!40000 ALTER TABLE `studio_checkouts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studio_live`
--

DROP TABLE IF EXISTS `studio_live`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_live` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `topic` varchar(24) NOT NULL,
  `organization_id` int(11) NOT NULL DEFAULT 0,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_live_org` (`organization_id`,`id`)
) ENGINE=InnoDB AUTO_INCREMENT=122 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studio_live`
--

LOCK TABLES `studio_live` WRITE;
/*!40000 ALTER TABLE `studio_live` DISABLE KEYS */;
INSERT INTO `studio_live` VALUES (120,'admin',1,1796151004123),(121,'workspace',6,1796151269474);
/*!40000 ALTER TABLE `studio_live` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studio_meta`
--

DROP TABLE IF EXISTS `studio_meta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_meta` (
  `meta_key` varchar(64) NOT NULL,
  `meta_value` mediumtext NOT NULL,
  PRIMARY KEY (`meta_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studio_meta`
--

LOCK TABLES `studio_meta` WRITE;
/*!40000 ALTER TABLE `studio_meta` DISABLE KEYS */;
INSERT INTO `studio_meta` VALUES ('google_client_id',''),('google_last_fault',''),('google_last_ok','1796150375861'),('gsu_9f1d4629a520c026671a80b78bd6d1c0','{\"exp\":1796150527,\"sub\":\"116129486359130501878\",\"email\":\"okyeresamuel278@gmail.com\",\"name\":\"Okyere Samuel\",\"picture\":\"https:\\/\\/lh3.googleusercontent.com\\/a\\/ACg8ocKewQjSJZvf8uAg1wKS3lWxYxziD-grrVzAB49k5u6HPMwK0RZ8=s96-c\"}'),('history_deleted','{}'),('legacy_library_import','1'),('legacy_opens_import','1'),('platform_login_v2','1'),('schema_revision','4b778adaee0d63a92b95fd5b6cdae852'),('tenant_profiles_v1','1');
/*!40000 ALTER TABLE `studio_meta` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studio_notifications`
--

DROP TABLE IF EXISTS `studio_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_notifications` (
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
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `studio_notifications`
--

LOCK TABLES `studio_notifications` WRITE;
/*!40000 ALTER TABLE `studio_notifications` DISABLE KEYS */;
INSERT INTO `studio_notifications` VALUES (8,1,0,'signup','University of Energy and Natural Resources joined Campaign Studio','No plan is assigned yet.','admin.html#institutions',NULL,1796141285760),(9,1,0,'signup','University of Energy and Natural Resources is waiting for activation','Open the institution and activate a plan.','admin.html#institutions',NULL,1796141285954),(10,1,0,'plan','University of Energy and Natural Resources started a free trial','Nkabom Starter is open for the trial window.','admin.html#institutions',NULL,1796141291757),(11,6,0,'plan','Free trial started','Nkabom Starter is open for the trial window.','billing.html',NULL,1796141291767);
/*!40000 ALTER TABLE `studio_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `studio_plans`
--

DROP TABLE IF EXISTS `studio_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_plans` (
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

--
-- Dumping data for table `studio_plans`
--

LOCK TABLES `studio_plans` WRITE;
/*!40000 ALTER TABLE `studio_plans` DISABLE KEYS */;
INSERT INTO `studio_plans` VALUES ('campus','Nkabom Enterprise',20000,24000,40,20000,'Multi-branch workflows, advanced security, API access, and onboarding for institutions.',3,1),('free','Free',500,0,3,500,'A 14-day workspace to organize contacts and see the relationship timeline.',0,1),('global','Government',100000,96000,100,100000,'Enterprise workspace for government, universities, and large networks.',4,1),('institution','Nkabom Growth',8000,12000,15,8000,'Automation, events, payments, the assistant, and live dashboards. The plan most teams should use.',2,1),('starter','Nkabom Starter',2000,4900,5,2000,'Contacts, pipelines, WhatsApp and SMS logging, surveys, and basic reporting.',1,1);
/*!40000 ALTER TABLE `studio_plans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `subscriptions`
--

DROP TABLE IF EXISTS `subscriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `subscriptions` (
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `subscriptions`
--

LOCK TABLES `subscriptions` WRITE;
/*!40000 ALTER TABLE `subscriptions` DISABLE KEYS */;
INSERT INTO `subscriptions` VALUES (5,6,'starter','trialing',0,'USD',14,'Free trial after the account was created',1796141291751,1797350891742,1796141291751,'','');
/*!40000 ALTER TABLE `subscriptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_access`
--

DROP TABLE IF EXISTS `support_access`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_access` (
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

--
-- Dumping data for table `support_access`
--

LOCK TABLES `support_access` WRITE;
/*!40000 ALTER TABLE `support_access` DISABLE KEYS */;
/*!40000 ALTER TABLE `support_access` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_messages`
--

DROP TABLE IF EXISTS `support_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_messages` (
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

--
-- Dumping data for table `support_messages`
--

LOCK TABLES `support_messages` WRITE;
/*!40000 ALTER TABLE `support_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `support_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_tickets`
--

DROP TABLE IF EXISTS `support_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_tickets` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_tickets`
--

LOCK TABLES `support_tickets` WRITE;
/*!40000 ALTER TABLE `support_tickets` DISABLE KEYS */;
/*!40000 ALTER TABLE `support_tickets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_api_keys`
--

DROP TABLE IF EXISTS `sx_api_keys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_api_keys` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_api_keys`
--

LOCK TABLES `sx_api_keys` WRITE;
/*!40000 ALTER TABLE `sx_api_keys` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_api_keys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_approvals`
--

DROP TABLE IF EXISTS `sx_approvals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_approvals` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_approvals`
--

LOCK TABLES `sx_approvals` WRITE;
/*!40000 ALTER TABLE `sx_approvals` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_approvals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_attendance`
--

DROP TABLE IF EXISTS `sx_attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_attendance` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `registration_id` int(10) unsigned NOT NULL,
  `session_id` int(10) unsigned NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_attend` (`registration_id`,`session_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_attendance`
--

LOCK TABLES `sx_attendance` WRITE;
/*!40000 ALTER TABLE `sx_attendance` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_brand`
--

DROP TABLE IF EXISTS `sx_brand`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_brand` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_brand`
--

LOCK TABLES `sx_brand` WRITE;
/*!40000 ALTER TABLE `sx_brand` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_brand` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_custom_fields`
--

DROP TABLE IF EXISTS `sx_custom_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_custom_fields` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `label` varchar(120) NOT NULL,
  `key_name` varchar(40) NOT NULL,
  `field_type` varchar(20) NOT NULL DEFAULT 'text',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_field` (`organization_id`,`key_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_custom_fields`
--

LOCK TABLES `sx_custom_fields` WRITE;
/*!40000 ALTER TABLE `sx_custom_fields` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_custom_values`
--

DROP TABLE IF EXISTS `sx_custom_values`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_custom_values` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `field_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `value` varchar(500) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_value` (`field_id`,`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_custom_values`
--

LOCK TABLES `sx_custom_values` WRITE;
/*!40000 ALTER TABLE `sx_custom_values` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_custom_values` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_documents`
--

DROP TABLE IF EXISTS `sx_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_documents` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_documents`
--

LOCK TABLES `sx_documents` WRITE;
/*!40000 ALTER TABLE `sx_documents` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_flow_runs`
--

DROP TABLE IF EXISTS `sx_flow_runs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_flow_runs` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_flow_runs`
--

LOCK TABLES `sx_flow_runs` WRITE;
/*!40000 ALTER TABLE `sx_flow_runs` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_flow_runs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_flows`
--

DROP TABLE IF EXISTS `sx_flows`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_flows` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `name` varchar(160) NOT NULL,
  `trigger_key` varchar(40) NOT NULL,
  `definition_json` longtext NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_flow_org` (`organization_id`,`trigger_key`,`active`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_flows`
--

LOCK TABLES `sx_flows` WRITE;
/*!40000 ALTER TABLE `sx_flows` DISABLE KEYS */;
INSERT INTO `sx_flows` VALUES (1,1,'Unpaid registration follow-up','registered_unpaid','[{\"key\":\"start\",\"type\":\"trigger\",\"trigger\":\"registered_unpaid\",\"next\":\"wait\"},{\"key\":\"wait\",\"type\":\"wait\",\"hours\":72,\"next\":\"check\"},{\"key\":\"check\",\"type\":\"branch\",\"if\":\"unpaid\",\"yes\":\"remind\",\"no\":\"thanks\"},{\"key\":\"remind\",\"type\":\"message\",\"channel\":\"email\",\"subject\":\"Your seat for {{program}} is still open\",\"body\":\"Hello {{name}}, your ticket {{ticket}} is waiting on payment. Reply if you need a different time.\",\"next\":\"task\"},{\"key\":\"task\",\"type\":\"task\",\"title\":\"Call {{name}} about {{program}}\",\"next\":\"stop\"},{\"key\":\"thanks\",\"type\":\"message\",\"channel\":\"email\",\"subject\":\"You are confirmed for {{program}}\",\"body\":\"Hello {{name}}, payment is in. Your ticket is {{ticket}}.\",\"next\":\"stop\"},{\"key\":\"stop\",\"type\":\"stop\"}]',1,1796089148379),(2,1,'Check-in welcome','checked_in','[{\"key\":\"start\",\"type\":\"trigger\",\"trigger\":\"checked_in\",\"next\":\"hello\"},{\"key\":\"hello\",\"type\":\"message\",\"channel\":\"email\",\"subject\":\"Welcome to {{program}}\",\"body\":\"Hello {{name}}, you are checked in. Keep ticket {{ticket}} for your certificate.\",\"next\":\"stop\"},{\"key\":\"stop\",\"type\":\"stop\"}]',1,1796089148379),(3,1,'Membership renewal','membership_expiring','[{\"key\":\"start\",\"type\":\"trigger\",\"trigger\":\"membership_expiring\",\"next\":\"note\"},{\"key\":\"note\",\"type\":\"message\",\"channel\":\"email\",\"subject\":\"Your membership renews soon\",\"body\":\"Hello {{name}}, your {{program}} membership is due. The office can take MTN MoMo, Telecel Cash, AirtelTigo Money, card, or bank transfer.\",\"next\":\"task\"},{\"key\":\"task\",\"type\":\"task\",\"title\":\"Renew membership for {{name}}\",\"next\":\"stop\"},{\"key\":\"stop\",\"type\":\"stop\"}]',1,1796089148379);
/*!40000 ALTER TABLE `sx_flows` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_forms`
--

DROP TABLE IF EXISTS `sx_forms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_forms` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_forms`
--

LOCK TABLES `sx_forms` WRITE;
/*!40000 ALTER TABLE `sx_forms` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_forms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_memberships`
--

DROP TABLE IF EXISTS `sx_memberships`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_memberships` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_memberships`
--

LOCK TABLES `sx_memberships` WRITE;
/*!40000 ALTER TABLE `sx_memberships` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_memberships` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_messages`
--

DROP TABLE IF EXISTS `sx_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_messages` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_messages`
--

LOCK TABLES `sx_messages` WRITE;
/*!40000 ALTER TABLE `sx_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_plans`
--

DROP TABLE IF EXISTS `sx_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_plans` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_plans`
--

LOCK TABLES `sx_plans` WRITE;
/*!40000 ALTER TABLE `sx_plans` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_plans` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_programs`
--

DROP TABLE IF EXISTS `sx_programs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_programs` (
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_programs`
--

LOCK TABLES `sx_programs` WRITE;
/*!40000 ALTER TABLE `sx_programs` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_programs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_registrations`
--

DROP TABLE IF EXISTS `sx_registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_registrations` (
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_registrations`
--

LOCK TABLES `sx_registrations` WRITE;
/*!40000 ALTER TABLE `sx_registrations` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_registrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_roles`
--

DROP TABLE IF EXISTS `sx_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_roles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL,
  `role_key` varchar(40) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sx_role` (`organization_id`,`email`,`role_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_roles`
--

LOCK TABLES `sx_roles` WRITE;
/*!40000 ALTER TABLE `sx_roles` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_sessions`
--

DROP TABLE IF EXISTS `sx_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_sessions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `program_id` int(10) unsigned NOT NULL,
  `name` varchar(160) NOT NULL,
  `room` varchar(120) NOT NULL DEFAULT '',
  `starts_at` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_sx_session_program` (`program_id`,`starts_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_sessions`
--

LOCK TABLES `sx_sessions` WRITE;
/*!40000 ALTER TABLE `sx_sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_signals`
--

DROP TABLE IF EXISTS `sx_signals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_signals` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_signals`
--

LOCK TABLES `sx_signals` WRITE;
/*!40000 ALTER TABLE `sx_signals` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_signals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_submissions`
--

DROP TABLE IF EXISTS `sx_submissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_submissions` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `organization_id` int(10) unsigned NOT NULL,
  `form_id` int(10) unsigned NOT NULL,
  `email` varchar(190) NOT NULL DEFAULT '',
  `answers_json` longtext NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'received',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_sub_org` (`organization_id`,`status`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_submissions`
--

LOCK TABLES `sx_submissions` WRITE;
/*!40000 ALTER TABLE `sx_submissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_submissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_webhook_log`
--

DROP TABLE IF EXISTS `sx_webhook_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_webhook_log` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `webhook_id` int(10) unsigned NOT NULL,
  `event_key` varchar(40) NOT NULL,
  `status_code` int(11) NOT NULL DEFAULT 0,
  `detail` varchar(300) NOT NULL DEFAULT '',
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sx_hook_log` (`webhook_id`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_webhook_log`
--

LOCK TABLES `sx_webhook_log` WRITE;
/*!40000 ALTER TABLE `sx_webhook_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_webhook_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sx_webhooks`
--

DROP TABLE IF EXISTS `sx_webhooks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sx_webhooks` (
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
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sx_webhooks`
--

LOCK TABLES `sx_webhooks` WRITE;
/*!40000 ALTER TABLE `sx_webhooks` DISABLE KEYS */;
/*!40000 ALTER TABLE `sx_webhooks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `templates`
--

DROP TABLE IF EXISTS `templates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `templates` (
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

--
-- Dumping data for table `templates`
--

LOCK TABLES `templates` WRITE;
/*!40000 ALTER TABLE `templates` DISABLE KEYS */;
/*!40000 ALTER TABLE `templates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `unsubscribes`
--

DROP TABLE IF EXISTS `unsubscribes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `unsubscribes` (
  `email` varchar(190) NOT NULL,
  `token` varchar(80) NOT NULL DEFAULT '',
  `unsubscribed_at` bigint(20) NOT NULL,
  `source` varchar(40) NOT NULL DEFAULT 'link',
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `unsubscribes`
--

LOCK TABLES `unsubscribes` WRITE;
/*!40000 ALTER TABLE `unsubscribes` DISABLE KEYS */;
/*!40000 ALTER TABLE `unsubscribes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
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
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'events@techhubafrica.org','$2y$10$DwqhVAIqV0OTAkYhj0/WCu6Ob5M64qNqBxWv./0Mq1fsE7d7FolYy',1792017802301,1793201539573,1,'','platform','en','password','','',1796151004090,'active',NULL,'','','',0,0,NULL,'','platform-events-af65bb',0,NULL,''),(9,'samfine278@gmail.com','$2y$10$wSfUgIuy3qV8DyUcyBRKR.WFQuFp7AsbBbepoM2YcSlxJK5bro9Ti',1796141285690,1796150375873,6,'Samuel Okyere','owner','en','google','110820596824058886480','https://lh3.googleusercontent.com/a/ACg8ocIX2jpOztrZgQ4hwPOJ6YLbnXCpkouYNwrU426fK39_2KMb8mM=s96-c',1796150375880,'active',NULL,'','','',0,0,NULL,'','university-of-energy-samuel-okyere-6504ec',0,NULL,'');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-23 17:01:35
-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Linux (x86_64)
--
-- Host: localhost    Database: tha_campaign_studio
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `studio_sessions`
--

DROP TABLE IF EXISTS `studio_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_sessions` (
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

--
-- Table structure for table `studio_2fa_pending`
--

DROP TABLE IF EXISTS `studio_2fa_pending`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_2fa_pending` (
  `token` varchar(80) NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `created_at` bigint(20) NOT NULL,
  `expires_at` bigint(20) NOT NULL,
  PRIMARY KEY (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `studio_login_attempts`
--

DROP TABLE IF EXISTS `studio_login_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `studio_login_attempts` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(190) NOT NULL,
  `ip` varchar(64) NOT NULL,
  `created_at` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempt` (`email`,`created_at`),
  KEY `idx_login_ip` (`ip`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-23 17:01:35
