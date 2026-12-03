-- MySQL dump 10.13  Distrib 8.0.34, for macos13 (x86_64)
--
-- Host: emachine.instantar.io    Database: Stockham
-- ------------------------------------------------------
-- Server version	9.3.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `building`
--

DROP TABLE IF EXISTS `building`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `building` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Address` varchar(200) NOT NULL,
  `City` varchar(200) NOT NULL,
  `Parking` varchar(2000) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000000 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `customer`
--

DROP TABLE IF EXISTS `customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customer` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `CustomerID` varchar(200) NOT NULL,
  `CustomerName` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`),
  UNIQUE KEY `CustomerID` (`CustomerID`)
) ENGINE=InnoDB AUTO_INCREMENT=10000088 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `customercontact`
--

DROP TABLE IF EXISTS `customercontact`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customercontact` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `FirstName` varchar(200) DEFAULT NULL,
  `LastName` varchar(200) DEFAULT NULL,
  `Email` varchar(200) DEFAULT NULL,
  `CustomerID` varchar(200) NOT NULL,
  PRIMARY KEY (`Id`),
  KEY `idx_customercontact_customerid` (`CustomerID`),
  CONSTRAINT `fk_customercontact_customer` FOREIGN KEY (`CustomerID`) REFERENCES `customer` (`CustomerID`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10011015 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `dfhitem`
--

DROP TABLE IF EXISTS `dfhitem`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dfhitem` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `UID` varchar(200) DEFAULT NULL,
  `Type` varchar(200) NOT NULL DEFAULT 'HDW',
  `Description` varchar(200) DEFAULT NULL,
  `JobNumber` varchar(200) DEFAULT NULL,
  `JobName` varchar(200) DEFAULT NULL,
  `PO` varchar(200) DEFAULT NULL,
  `Location` varchar(200) DEFAULT NULL,
  `Item` varchar(200) DEFAULT NULL,
  `Class` varchar(200) DEFAULT NULL,
  `MarkNumber` varchar(200) DEFAULT NULL,
  `Quantity` int DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `Hand` varchar(200) DEFAULT NULL,
  `ParentID` varchar(200) DEFAULT NULL,
  `LocationName` varchar(200) DEFAULT NULL,
  `HDW_SET_TYPE` varchar(200) DEFAULT NULL,
  `HDW_SET_ID` varchar(200) DEFAULT NULL,
  `HDW_ITEM_ID` varchar(200) DEFAULT NULL,
  `PURCHASE_ORDER_ID` varchar(200) DEFAULT NULL,
  `HDW_SET_CODE` varchar(200) DEFAULT NULL,
  `LEAF` varchar(200) DEFAULT NULL,
  `PROJECT_ID` varchar(200) DEFAULT NULL,
  `HDW_XREF_ID` varchar(200) DEFAULT NULL,
  `OPENING_ID` varchar(200) DEFAULT NULL,
  `HDW_SET_DETAIL_QTY` varchar(200) DEFAULT NULL,
  `Status` varchar(200) NOT NULL DEFAULT 'OPEN',
  `BoxName` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10050131 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `emails_master`
--

DROP TABLE IF EXISTS `emails_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emails_master` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `display_name` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_emails_master_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=10000043 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `employees`
--

DROP TABLE IF EXISTS `employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `employees` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Employee` varchar(200) NOT NULL,
  `Last` varchar(200) DEFAULT NULL,
  `First` varchar(200) DEFAULT NULL,
  `Social Security/Social Insurance Number` varchar(200) NOT NULL,
  `Status` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `ResourceParentID` varchar(200) DEFAULT NULL,
  `Taper` tinyint DEFAULT '0',
  `ForemanParentIDs` varchar(200) DEFAULT NULL,
  `ShirtSize` varchar(10) DEFAULT NULL,
  `FEID` varchar(200) DEFAULT NULL,
  `Party` varchar(200) DEFAULT NULL,
  `Division` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `Employee_UNIQUE` (`Employee`),
  UNIQUE KEY `FEID_UNIQUE` (`FEID`)
) ENGINE=InnoDB AUTO_INCREMENT=10132823 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `equipment_master`
--

DROP TABLE IF EXISTS `equipment_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `equipment_master` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `description` varchar(255) NOT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_equipment_desc` (`description`),
  KEY `idx_equipment_desc` (`description`)
) ENGINE=InnoDB AUTO_INCREMENT=10000037 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `expenses_master`
--

DROP TABLE IF EXISTS `expenses_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `expenses_master` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `description` varchar(255) NOT NULL,
  `CostCodeID` int DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_expenses_desc` (`description`),
  KEY `idx_expenses_desc` (`description`),
  KEY `idx_expenses_costcodeid` (`CostCodeID`)
) ENGINE=InnoDB AUTO_INCREMENT=10000042 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `floor`
--

DROP TABLE IF EXISTS `floor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `floor` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `BuildingID` varchar(200) NOT NULL,
  `Name` varchar(200) NOT NULL,
  `DeckFT` int DEFAULT NULL,
  `DeckIN` int DEFAULT NULL,
  `CeilingFT` int DEFAULT NULL,
  `CeilingIN` int DEFAULT NULL,
  `Finishes` varchar(2000) DEFAULT NULL,
  `Notes` varchar(2000) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000000 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `job`
--

DROP TABLE IF EXISTS `job`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `JobNo` varchar(200) NOT NULL,
  `JobName` varchar(200) DEFAULT NULL,
  `Address` varchar(200) DEFAULT NULL,
  `City` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `Division` varchar(200) DEFAULT NULL,
  `PMEmail` varchar(200) DEFAULT NULL,
  `PMID` varchar(200) DEFAULT NULL,
  `CustomerID` varchar(200) DEFAULT NULL,
  `PMName` varchar(200) DEFAULT NULL,
  `CustomerName` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `JobNo_UNIQUE` (`JobNo`)
) ENGINE=InnoDB AUTO_INCREMENT=10012683 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `job_employees`
--

DROP TABLE IF EXISTS `job_employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_employees` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `JobNo` varchar(200) NOT NULL,
  `Employee` varchar(200) DEFAULT NULL,
  `Color` varchar(20) DEFAULT '#e1e1e1',
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `Notes` varchar(2000) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uk_job_employee` (`JobNo`,`Employee`),
  KEY `fk_employee_code` (`Employee`),
  CONSTRAINT `fk_employee_code` FOREIGN KEY (`Employee`) REFERENCES `employees` (`Employee`) ON DELETE CASCADE,
  CONSTRAINT `fk_jobno` FOREIGN KEY (`JobNo`) REFERENCES `job` (`JobNo`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2575 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `materials_master`
--

DROP TABLE IF EXISTS `materials_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `materials_master` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `description` varchar(255) NOT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `CostCodeID` int DEFAULT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_materials_desc` (`description`),
  KEY `idx_materials_desc` (`description`)
) ENGINE=InnoDB AUTO_INCREMENT=10000065 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `payroll_cutoff_date`
--

DROP TABLE IF EXISTS `payroll_cutoff_date`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payroll_cutoff_date` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `CutoffDate` datetime DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000001 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `printer`
--

DROP TABLE IF EXISTS `printer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `printer` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Username` varchar(200) DEFAULT NULL,
  `SerialNumber` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000014 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `receipt`
--

DROP TABLE IF EXISTS `receipt`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `receipt` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Expense` varchar(200) DEFAULT NULL,
  `Amount` float DEFAULT '0',
  `Receipt` varchar(200) DEFAULT NULL,
  `ParentId` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL DEFAULT 'jitenderh@gmail.com',
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `EmployeeName` varchar(200) DEFAULT NULL,
  `Job` varchar(200) DEFAULT NULL,
  `TimecardDate` varchar(200) DEFAULT NULL,
  `ExpenseType` varchar(200) DEFAULT NULL,
  `PayrollAccount` varchar(200) DEFAULT NULL,
  `TradeCode` varchar(200) DEFAULT NULL,
  `Employee` varchar(200) DEFAULT NULL,
  `PayClass` varchar(200) DEFAULT NULL,
  `CostType` varchar(200) DEFAULT NULL,
  `CurrentUser` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10021677 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `resourcecard`
--

DROP TABLE IF EXISTS `resourcecard`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resourcecard` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Job` varchar(200) NOT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `Foreman` varchar(200) DEFAULT NULL,
  `Workers` varchar(2000) DEFAULT NULL,
  `Safety` varchar(200) DEFAULT NULL,
  `IsActive` tinyint DEFAULT '1',
  `JobNo` varchar(200) NOT NULL,
  `Address` varchar(200) DEFAULT NULL,
  `WorkerIDs` varchar(2000) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10006772 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_equipment`
--

DROP TABLE IF EXISTS `tag_equipment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_equipment` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `equipment_id` int DEFAULT NULL,
  `qty` decimal(10,2) DEFAULT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_tag_equipment` (`tag_id`,`equipment_id`),
  KEY `tag_id` (`tag_id`),
  KEY `idx_tag_equipment_equipment_id` (`equipment_id`),
  CONSTRAINT `tag_equipment_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10000106 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_issues`
--

DROP TABLE IF EXISTS `tag_issues`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_issues` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `issue_id` varchar(255) NOT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_tag_issue` (`tag_id`,`issue_id`),
  KEY `idx_tag_issues_tag_id` (`tag_id`),
  CONSTRAINT `tag_issues_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10000028 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_labor`
--

DROP TABLE IF EXISTS `tag_labor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_labor` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `trade_id` int NOT NULL,
  `employee_id` int DEFAULT NULL,
  `regularhours` decimal(5,2) DEFAULT NULL,
  `overtime` decimal(5,2) DEFAULT NULL,
  `doubletime` decimal(5,2) DEFAULT NULL,
  `employee_name` varchar(200) NOT NULL,
  PRIMARY KEY (`Id`),
  KEY `tag_id` (`tag_id`),
  KEY `trade_id` (`trade_id`),
  KEY `idx_tag_labor_employee_id` (`employee_id`),
  CONSTRAINT `fk_tag_labor_employee` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`Id`),
  CONSTRAINT `tag_labor_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE,
  CONSTRAINT `tag_labor_ibfk_3` FOREIGN KEY (`trade_id`) REFERENCES `trade` (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000139 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_labor_rates`
--

DROP TABLE IF EXISTS `tag_labor_rates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_labor_rates` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `LaborType` varchar(255) NOT NULL,
  `Amount` varchar(255) NOT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_tag_labor_rates_labortype` (`LaborType`)
) ENGINE=InnoDB AUTO_INCREMENT=10000006 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_materials`
--

DROP TABLE IF EXISTS `tag_materials`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_materials` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `material_id` int NOT NULL,
  `qty` float DEFAULT NULL,
  `length` text,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_tag_material` (`tag_id`,`material_id`),
  KEY `tag_id` (`tag_id`),
  KEY `idx_tag_materials_material_id` (`material_id`),
  CONSTRAINT `material_id_fk` FOREIGN KEY (`material_id`) REFERENCES `materials_master` (`Id`),
  CONSTRAINT `tag_materials_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10000152 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_other_expenses`
--

DROP TABLE IF EXISTS `tag_other_expenses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_other_expenses` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `expenses_description` varchar(400) NOT NULL,
  `qty` decimal(5,2) DEFAULT NULL,
  `expenses_id` int DEFAULT NULL,
  PRIMARY KEY (`Id`),
  KEY `tag_id` (`tag_id`),
  KEY `idx_tag_other_expenses_expenses_id` (`expenses_id`),
  CONSTRAINT `fk_tag_other_expenses_expenses` FOREIGN KEY (`expenses_id`) REFERENCES `expenses_master` (`Id`),
  CONSTRAINT `tag_other_expenses_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10000162 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_photos`
--

DROP TABLE IF EXISTS `tag_photos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_photos` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `photo_url` varchar(500) NOT NULL,
  `uploaded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `description` varchar(500) DEFAULT NULL,
  PRIMARY KEY (`Id`),
  KEY `tag_id` (`tag_id`),
  CONSTRAINT `tag_photos_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10000097 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tag_signature`
--

DROP TABLE IF EXISTS `tag_signature`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tag_signature` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_id` int NOT NULL,
  `name` varchar(200) NOT NULL,
  `role` varchar(100) DEFAULT NULL,
  `signature` text,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `description` varchar(2000) DEFAULT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `uq_tag_signature_tag_id` (`tag_id`),
  CONSTRAINT `tag_signature_ibfk_1` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`Id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10000059 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `tags`
--

DROP TABLE IF EXISTS `tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tags` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `tag_number` varchar(20) NOT NULL,
  `description` text,
  `tag_date` date DEFAULT NULL,
  `charges_complete` tinyint DEFAULT '0',
  `signature_url` varchar(500) DEFAULT NULL,
  `signature_title` varchar(100) DEFAULT NULL,
  `status` enum('Draft','Submitted','Approved') NOT NULL,
  `sent_to` varchar(100) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `IsPremium` tinyint NOT NULL DEFAULT '0',
  `NoSigReason` varchar(200) DEFAULT NULL,
  `JobNo` varchar(200) DEFAULT NULL,
  `JobName` varchar(200) DEFAULT NULL,
  `CustomerID` varchar(200) DEFAULT NULL,
  `PMEmail` varchar(200) DEFAULT NULL,
  `JobAddress` varchar(400) DEFAULT NULL,
  PRIMARY KEY (`Id`),
  UNIQUE KEY `tag_number` (`tag_number`)
) ENGINE=InnoDB AUTO_INCREMENT=10000134 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `timecard`
--

DROP TABLE IF EXISTS `timecard`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `timecard` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Day` varchar(200) DEFAULT NULL,
  `Date` datetime DEFAULT NULL,
  `Overtime` float DEFAULT NULL,
  `RegularHours` varchar(200) DEFAULT NULL,
  `StartTime` time DEFAULT NULL,
  `EndTime` time DEFAULT NULL,
  `Department` varchar(200) DEFAULT NULL,
  `Notes` varchar(1000) DEFAULT NULL,
  `Job` varchar(200) DEFAULT NULL,
  `AllOvertime` varchar(200) DEFAULT NULL,
  `Doubletime` float DEFAULT NULL,
  `TradeIcon` varchar(1000) DEFAULT NULL,
  `CurrentUser` varchar(200) DEFAULT NULL,
  `EMPLOYEE` varchar(200) DEFAULT NULL,
  `TradeCode` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL DEFAULT 'jitenderh@gmail.com',
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `Regular` float DEFAULT NULL,
  `FullName` varchar(200) DEFAULT NULL,
  `ReceiptAmount` float DEFAULT NULL,
  `ReceiptLink` varchar(2000) DEFAULT NULL,
  `ForemanHours` float DEFAULT NULL,
  `Foreman` varchar(200) DEFAULT NULL,
  `ForemanDept` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10197757 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `timecardmodel`
--

DROP TABLE IF EXISTS `timecardmodel`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `timecardmodel` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Day` varchar(200) DEFAULT NULL,
  `Date` datetime DEFAULT NULL,
  `Overtime` float DEFAULT NULL,
  `RegularHours` varchar(200) DEFAULT NULL,
  `StartTime` time DEFAULT NULL,
  `EndTime` time DEFAULT NULL,
  `Job` varchar(100) DEFAULT NULL,
  `Department` varchar(100) DEFAULT NULL,
  `Notes` varchar(500) DEFAULT NULL,
  `AllOvertime` varchar(200) DEFAULT NULL,
  `Doubletime` float DEFAULT NULL,
  `CurrentUser` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL DEFAULT 'jitenderh@gmail.com',
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `EMPLOYEE` varchar(200) DEFAULT NULL,
  `FullName` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000007 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `timecardsummary`
--

DROP TABLE IF EXISTS `timecardsummary`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `timecardsummary` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `Day` varchar(200) DEFAULT NULL,
  `Date` datetime DEFAULT CURRENT_TIMESTAMP,
  `Overtime` float DEFAULT '0',
  `RegularHours` varchar(200) DEFAULT NULL,
  `StartTime` time DEFAULT NULL,
  `EndTime` time DEFAULT NULL,
  `Job` varchar(100) DEFAULT NULL,
  `Department` varchar(100) DEFAULT NULL,
  `Notes` varchar(500) DEFAULT NULL,
  `AllOvertime` varchar(200) DEFAULT '0',
  `Doubletime` float DEFAULT '0',
  `CurrentUser` varchar(200) DEFAULT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) NOT NULL DEFAULT 'jitenderh@gmail.com',
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `EMPLOYEE` varchar(200) DEFAULT NULL,
  `FullName` varchar(200) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10167953 DEFAULT CHARSET=utf8mb3;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `trade`
--

DROP TABLE IF EXISTS `trade`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `trade` (
  `Id` int NOT NULL AUTO_INCREMENT,
  `TradeCode` varchar(200) NOT NULL,
  `TradeName` varchar(200) NOT NULL,
  `Category` varchar(200) DEFAULT NULL,
  `Icon` varchar(1000) NOT NULL,
  `CreatedDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `CreatedById` varchar(200) DEFAULT NULL,
  `LastModifiedDate` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `LastModifiedById` varchar(200) NOT NULL DEFAULT '',
  `ForTimecard` tinyint NOT NULL DEFAULT '1',
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB AUTO_INCREMENT=10000436 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-03  0:08:31
