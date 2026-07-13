-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Sep 24, 2025 at 03:51 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `kiwiprinttoys`
--

-- --------------------------------------------------------

--
-- Table structure for table `admins`
--

CREATE TABLE `admins` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `message` text NOT NULL,
  `reply` text DEFAULT NULL,
  `status` enum('new','replied') DEFAULT 'new',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `email`, `message`, `reply`, `status`, `created_at`) VALUES
(1, 'chris Mathew', 'chris@cls.com', 'Phone: 0228820288 | Subject: general | Message: hi do you have this product ', 'HIII TEST REPLY IS WORKING OR NOT ', 'replied', '2025-09-18 07:26:43'),
(2, 'test1 test===1', 'jack@cls.com', 'Phone: N/A | Subject: support | Message: hiiii', 'received ', 'replied', '2025-09-18 07:43:44'),
(3, 'kevin L..', 'KEVIN@CLS.COM', 'Phone: 0228820288 | Subject: general | Message: TEST5', 'WORKING', 'replied', '2025-09-19 05:44:59'),
(4, 'pardeep singh', 'sandy.singh1298@gmail.com', 'Phone: 0278329869 | Subject: general | Message: hiiii', 'WORKING perfect', 'replied', '2025-09-19 06:18:52'),
(5, 'test2 kk', 'mark@cls.com', 'Phone: 0228820288 | Subject: support | Message: test2', 'working fine', 'replied', '2025-09-22 07:06:25'),
(6, 'test3 PK', 'mark@cls.com', 'Phone: 0228820288 | Subject: orders | Message: PK ORDERS TEST', NULL, 'new', '2025-09-22 08:00:31'),
(7, 'test3 PK', 'mark@cls.com', 'Phone: 0228820288 | Subject: orders | Message: PK test', NULL, 'new', '2025-09-22 08:08:21');

-- --------------------------------------------------------

--
-- Table structure for table `enquiries`
--

CREATE TABLE `enquiries` (
  `id` int(11) NOT NULL,
  `customer_name` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `message` text DEFAULT NULL,
  `reply` text DEFAULT NULL,
  `status` enum('Open','Closed') DEFAULT 'Open',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `customer_name` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `product_name` varchar(100) NOT NULL,
  `quantity` int(11) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Pending',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `delivery_address` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `customer_name`, `email`, `product_name`, `quantity`, `status`, `created_at`, `delivery_address`) VALUES
(3, 'Guest', 'guest@example.com', 'octopus', 1, 'Shipped', '2025-09-22 04:08:22', ''),
(4, 'jango', 'jango@cls.com', 'Cat', 1, 'Shipped', '2025-09-22 07:12:01', ''),
(5, 'khush', 'kaurkhush@cls.com', 'Cat', 1, 'Pending', '2025-09-22 08:11:38', ''),
(6, 'Guest', 'guest@example.com', 'whistle sparrow', 1, 'Pending', '2025-09-22 08:20:14', ''),
(7, 'Guest', 'guest@example.com', 'Cat', 1, 'Pending', '2025-09-23 04:19:07', '');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `ID` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `description` text DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`ID`, `name`, `price`, `description`, `image`, `created_at`) VALUES
(1, 'Dragon', 29.99, 'Hand-painted 3D dragon toy', '/uploads/1758262637886.jpg', '2025-08-25 07:33:02'),
(2, 'Cat', 9.99, 'High-quality 3D Cats', '/uploads/1758262643577.jpg', '2025-08-25 07:33:02'),
(3, 'octopus', 5.00, '3pcs 3D Printed Articulated Octopus Figurines, Flexible Jointed Octopus Decor, Plastic, with No Electricity Required', '/uploads/1758262650633.jpg', '2025-08-29 22:34:38'),
(4, 'snake', 15.00, '3DPrintedLargeSnake-Black', '/uploads/1758262657025.jpg', '2025-09-03 07:47:30'),
(6, 'whistle sparrow', 25.00, '3D-Printed Whistling Bird Animal', '/uploads/1758262615993.jpg', '2025-09-03 07:49:28'),
(14, 'Frog', 15.99, '3D printed Frog', '/uploads/1758262109339.jpg', '2025-09-18 08:08:30');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `session_id` varchar(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `expires` int(11) UNSIGNED NOT NULL,
  `data` mediumtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `slideshow`
--

CREATE TABLE `slideshow` (
  `ID` int(11) NOT NULL,
  `Image_Url` varchar(255) NOT NULL,
  `Caption_Title` varchar(100) DEFAULT NULL,
  `Caption_Body` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `slideshow`
--

INSERT INTO `slideshow` (`ID`, `Image_Url`, `Caption_Title`, `Caption_Body`, `created_at`) VALUES
(1, '/public/uploads/dragon.jpg', 'Dragon', 'Bring magic to your life!', '2025-08-25 07:33:02'),
(2, '/public/uploads/cat.jpg', 'Fidget Fun', 'Relax and play with our toys!', '2025-08-25 07:33:02');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','customer') NOT NULL DEFAULT 'customer',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `status` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password`, `role`, `created_at`, `status`) VALUES
(2, 'John Doe', 'john@sdl.com', 'john123', 'customer', '2025-08-25 07:33:02', ''),
(3, 'Jane ', 'jane@cls.com', 'jane123', 'customer', '2025-08-25 07:33:02', ''),
(4, 'khush', 'kaurkhush@cls.com', '1234', 'admin', '2025-08-25 07:35:01', ''),
(5, 'tom', 'tom@sdl.com', 'tom1234', 'customer', '2025-08-25 07:54:58', ''),
(6, 'jango', 'jango@cls.com', '$2b$10$Q937py5VR291QYXDcINXEOSYH6BZ6R.az3SFXtlzOppK.ZDRt8cse', 'customer', '2025-08-29 22:40:40', ''),
(9, 'mike', 'mikekameta@outlook.com', '$2b$10$tojQG3YQoBvkdk5itc31he9sNLWvfGJsYGwNFRIpbcu8P9mI0GwU2', 'customer', '2025-08-31 05:27:00', ''),
(10, 'chris', 'chris@cls.com', 'chris1234', 'customer', '2025-09-15 06:28:03', 'pending'),
(12, 'kd S', 'kd@cls.com', 'kd1234', 'customer', '2025-09-22 07:34:19', 'pending');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `enquiries`
--
ALTER TABLE `enquiries`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`ID`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`session_id`);

--
-- Indexes for table `slideshow`
--
ALTER TABLE `slideshow`
  ADD PRIMARY KEY (`ID`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admins`
--
ALTER TABLE `admins`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `enquiries`
--
ALTER TABLE `enquiries`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `slideshow`
--
ALTER TABLE `slideshow`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
