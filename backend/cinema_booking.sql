-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 10, 2026 at 08:53 PM
-- Server version: 10.11.19-MariaDB
-- PHP Version: 8.5.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `cinema_booking`
--

-- --------------------------------------------------------

--
-- Table structure for table `bookings`
--

CREATE TABLE `bookings` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `showtime_id` int(11) NOT NULL,
  `promo_code_id` int(11) DEFAULT NULL,
  `subtotal_amount` decimal(10,2) NOT NULL,
  `discount_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_amount` decimal(10,2) NOT NULL,
  `status` enum('PENDING','PAID','CANCELLED','FAILED','REFUNDED') DEFAULT 'PENDING',
  `hold_expires_at` datetime NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `bookings`
--

INSERT INTO `bookings` (`id`, `user_id`, `showtime_id`, `promo_code_id`, `subtotal_amount`, `discount_amount`, `total_amount`, `status`, `hold_expires_at`, `created_at`) VALUES
(1, 4, 3, 2, 545000.00, 50000.00, 495000.00, 'PAID', '2026-12-11 02:06:49', '2026-12-10 18:56:49'),
(2, 4, 1, 2, 505000.00, 50000.00, 455000.00, 'PAID', '2026-12-11 02:18:57', '2026-12-10 19:08:57'),
(3, 4, 3, 2, 415000.00, 50000.00, 365000.00, 'PAID', '2026-12-11 02:19:21', '2026-12-10 19:09:21'),
(4, 4, 2, 2, 495000.00, 50000.00, 445000.00, 'PAID', '2026-12-11 02:36:57', '2026-12-10 19:26:57'),
(5, 4, 2, 2, 830000.00, 50000.00, 780000.00, 'FAILED', '2026-12-11 02:37:32', '2026-12-10 19:27:32'),
(6, 4, 2, 2, 555000.00, 50000.00, 505000.00, 'PAID', '2026-12-11 02:38:21', '2026-12-10 19:28:21'),
(7, 2, 2, 2, 205000.00, 50000.00, 155000.00, 'PAID', '2026-12-11 02:45:40', '2026-12-10 19:35:40'),
(8, 4, 2, 2, 545000.00, 50000.00, 495000.00, 'PAID', '2026-12-11 02:49:29', '2026-12-10 19:39:29'),
(9, 4, 3, 2, 480000.00, 50000.00, 430000.00, 'PAID', '2026-12-11 02:49:53', '2026-12-10 19:39:53');

-- --------------------------------------------------------

--
-- Table structure for table `booking_combos`
--

CREATE TABLE `booking_combos` (
  `id` int(11) NOT NULL,
  `booking_id` int(11) NOT NULL,
  `combo_id` int(11) NOT NULL,
  `quantity` int(11) NOT NULL,
  `unit_price` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `booking_combos`
--

INSERT INTO `booking_combos` (`id`, `booking_id`, `combo_id`, `quantity`, `unit_price`) VALUES
(1, 1, 1, 1, 65000.00),
(2, 2, 1, 3, 65000.00),
(3, 3, 2, 1, 105000.00),
(4, 4, 1, 1, 65000.00),
(5, 4, 2, 1, 105000.00),
(6, 5, 1, 2, 65000.00),
(7, 5, 2, 2, 105000.00),
(8, 6, 1, 1, 65000.00),
(9, 7, 1, 1, 65000.00),
(10, 8, 2, 1, 105000.00),
(11, 9, 1, 1, 65000.00),
(12, 9, 2, 1, 105000.00);

-- --------------------------------------------------------

--
-- Table structure for table `cinemas`
--

CREATE TABLE `cinemas` (
  `id` int(11) NOT NULL,
  `name` varchar(120) NOT NULL,
  `address` varchar(255) NOT NULL,
  `city` varchar(80) NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cinemas`
--

INSERT INTO `cinemas` (`id`, `name`, `address`, `city`, `created_at`) VALUES
(1, 'CineBooking Ha Dong', '10 Tran Phu, Ha Dong, Ha Noi', 'Ha Noi', '2026-12-10 18:42:20'),
(2, 'CineBooking Cau Giay', '241 Xuan Thuy, Cau Giay, Ha Noi', 'Ha Noi', '2026-12-10 18:42:20');

-- --------------------------------------------------------

--
-- Table structure for table `combos`
--

CREATE TABLE `combos` (
  `id` int(11) NOT NULL,
  `name` varchar(120) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `image_url` varchar(255) DEFAULT NULL,
  `is_available` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `combos`
--

INSERT INTO `combos` (`id`, `name`, `description`, `price`, `image_url`, `is_available`) VALUES
(1, 'Combo Solo (1 Bap + 1 Nuoc)', '1 Bap rang bo vi tuy chon + 1 Coca-Cola lon lon', 65000.00, 'https://placehold.co/200x200?text=Combo+Solo', 1),
(2, 'Combo Couple (1 Bap Lon + 2 Nuoc)', '1 Bap rang bo lon + 2 Nuoc ngot tuy chon', 105000.00, 'https://placehold.co/200x200?text=Combo+Couple', 1);

-- --------------------------------------------------------

--
-- Table structure for table `movies`
--

CREATE TABLE `movies` (
  `id` int(11) NOT NULL,
  `title` varchar(200) NOT NULL,
  `genre` varchar(100) NOT NULL,
  `duration_minutes` int(11) NOT NULL,
  `release_date` date NOT NULL,
  `poster_url` varchar(255) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('NOW_SHOWING','COMING_SOON','ENDED') DEFAULT 'NOW_SHOWING'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `movies`
--

INSERT INTO `movies` (`id`, `title`, `genre`, `duration_minutes`, `release_date`, `poster_url`, `description`, `status`) VALUES
(1, 'Dia Dao: Mat Troi Trong Bong Toi', 'Lich su', 128, '2026-04-30', 'http://127.0.0.1:8000/uploads/posters/14b61b0af5c8414b86e499b4e57a80e6.jpg', 'Phim chien tranh lich su Viet Nam', 'NOW_SHOWING'),
(2, 'Tham Tu Lung Danh Conan: Ngoi Sao 5 Canh', 'Hoat hinh', 110, '2026-07-15', 'http://127.0.0.1:8000/uploads/posters/cc791f401ba64d18877f6bc6c07fe538.jpg', 'Vu an bi an tai Hakodate', 'NOW_SHOWING'),
(3, 'Lật Mặt 8', 'Hanh dong', 120, '2026-12-14', 'http://127.0.0.1:8000/uploads/posters/a19d6d7e91d34d4185d25e7ffc5fe1bc.jpg', 'Vong tay nang', 'NOW_SHOWING');

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `booking_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `payment_method` enum('QR_BANKING','EWALLET','CARD','SYSTEM_REFUND') DEFAULT 'QR_BANKING',
  `transaction_ref` varchar(100) NOT NULL,
  `status` enum('PENDING','SUCCESS','FAILED','REFUNDED') DEFAULT 'PENDING',
  `note` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `booking_id`, `user_id`, `amount`, `payment_method`, `transaction_ref`, `status`, `note`, `created_at`) VALUES
(1, 1, 4, 495000.00, 'QR_BANKING', 'TX-1-5D210267', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 18:56:54'),
(2, 2, 4, 455000.00, 'QR_BANKING', 'TX-2-1A727DEE', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:09:02'),
(3, 3, 4, 365000.00, 'QR_BANKING', 'TX-3-A3ED0E90', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:09:27'),
(4, 4, 4, 445000.00, 'QR_BANKING', 'TX-4-2A48EFBB', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:27:06'),
(5, 5, 4, 780000.00, 'QR_BANKING', 'TX-5-1648528B', 'FAILED', 'Giao dich loi - da giai phong ghe', '2026-12-10 19:27:36'),
(6, 6, 4, 505000.00, 'QR_BANKING', 'TX-6-19551A76', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:28:23'),
(7, 7, 2, 155000.00, 'QR_BANKING', 'TX-7-C7DD1064', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:35:43'),
(8, 8, 4, 495000.00, 'QR_BANKING', 'TX-8-CCF0D79C', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:39:33'),
(9, 9, 4, 430000.00, 'QR_BANKING', 'TX-9-92A2A6DD', 'SUCCESS', 'Thanh toan ve thanh cong', '2026-12-10 19:40:01');

-- --------------------------------------------------------

--
-- Table structure for table `promo_codes`
--

CREATE TABLE `promo_codes` (
  `id` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `discount_type` enum('PERCENT','FIXED') NOT NULL,
  `discount_value` decimal(10,2) NOT NULL,
  `min_order_amount` decimal(10,2) NOT NULL DEFAULT 0.00,
  `max_uses` int(11) NOT NULL DEFAULT 100,
  `used_count` int(11) NOT NULL DEFAULT 0,
  `expires_at` datetime NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `max_uses_per_user` int(11) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `promo_codes`
--

INSERT INTO `promo_codes` (`id`, `code`, `discount_type`, `discount_value`, `min_order_amount`, `max_uses`, `used_count`, `expires_at`, `is_active`, `max_uses_per_user`) VALUES
(1, 'GIAM20', 'PERCENT', 20.00, 150000.00, 500, 0, '2027-12-31 23:59:59', 1, 1),
(2, 'GIAM50K', 'FIXED', 50000.00, 500000.00, 300, 8, '2027-12-31 23:59:59', 1, 1),
(4, 'GIAM20K', 'FIXED', 20000.00, 150000.00, 100, 0, '0000-00-00 00:00:00', 1, 1);

-- --------------------------------------------------------

--
-- Table structure for table `rooms`
--

CREATE TABLE `rooms` (
  `id` int(11) NOT NULL,
  `cinema_id` int(11) NOT NULL,
  `name` varchar(50) NOT NULL,
  `total_rows` int(11) NOT NULL,
  `seats_per_row` int(11) NOT NULL,
  `total_seats` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `rooms`
--

INSERT INTO `rooms` (`id`, `cinema_id`, `name`, `total_rows`, `seats_per_row`, `total_seats`) VALUES
(1, 1, 'Phong Chieu 01 (2D)', 3, 6, 18),
(2, 2, 'Phong IMAX 01', 3, 6, 18);

-- --------------------------------------------------------

--
-- Table structure for table `seats`
--

CREATE TABLE `seats` (
  `id` int(11) NOT NULL,
  `room_id` int(11) NOT NULL,
  `seat_row` varchar(5) NOT NULL,
  `seat_number` int(11) NOT NULL,
  `seat_type` enum('STANDARD','VIP','COUPLE') DEFAULT 'STANDARD',
  `is_active` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `seats`
--

INSERT INTO `seats` (`id`, `room_id`, `seat_row`, `seat_number`, `seat_type`, `is_active`) VALUES
(1, 1, 'A', 1, 'STANDARD', 1),
(2, 1, 'A', 2, 'STANDARD', 1),
(3, 1, 'A', 3, 'STANDARD', 1),
(4, 1, 'A', 4, 'STANDARD', 1),
(5, 1, 'A', 5, 'STANDARD', 1),
(6, 1, 'A', 6, 'STANDARD', 1),
(7, 1, 'B', 1, 'VIP', 1),
(8, 1, 'B', 2, 'VIP', 1),
(9, 1, 'B', 3, 'VIP', 1),
(10, 1, 'B', 4, 'VIP', 1),
(11, 1, 'B', 5, 'VIP', 1),
(12, 1, 'B', 6, 'VIP', 1),
(13, 1, 'C', 1, 'COUPLE', 1),
(14, 1, 'C', 2, 'COUPLE', 1),
(15, 1, 'C', 3, 'COUPLE', 1),
(16, 1, 'C', 4, 'COUPLE', 1),
(17, 1, 'C', 5, 'COUPLE', 1),
(18, 1, 'C', 6, 'COUPLE', 1),
(19, 2, 'A', 1, 'STANDARD', 1),
(20, 2, 'A', 2, 'STANDARD', 1),
(21, 2, 'A', 3, 'STANDARD', 1),
(22, 2, 'A', 4, 'STANDARD', 1),
(23, 2, 'A', 5, 'STANDARD', 1),
(24, 2, 'A', 6, 'STANDARD', 1),
(25, 2, 'B', 1, 'VIP', 1),
(26, 2, 'B', 2, 'VIP', 1),
(27, 2, 'B', 3, 'VIP', 1),
(28, 2, 'B', 4, 'VIP', 1),
(29, 2, 'B', 5, 'VIP', 1),
(30, 2, 'B', 6, 'VIP', 1),
(31, 2, 'C', 1, 'COUPLE', 1),
(32, 2, 'C', 2, 'COUPLE', 1),
(33, 2, 'C', 3, 'COUPLE', 1),
(34, 2, 'C', 4, 'COUPLE', 1),
(35, 2, 'C', 5, 'COUPLE', 1),
(36, 2, 'C', 6, 'COUPLE', 1);

-- --------------------------------------------------------

--
-- Table structure for table `showtimes`
--

CREATE TABLE `showtimes` (
  `id` int(11) NOT NULL,
  `movie_id` int(11) NOT NULL,
  `room_id` int(11) NOT NULL,
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `cleaning_buffer_minutes` int(11) NOT NULL DEFAULT 15,
  `base_price` decimal(10,2) NOT NULL,
  `status` enum('SCHEDULED','CANCELLED') DEFAULT 'SCHEDULED'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `showtimes`
--

INSERT INTO `showtimes` (`id`, `movie_id`, `room_id`, `start_time`, `end_time`, `cleaning_buffer_minutes`, `base_price`, `status`) VALUES
(1, 1, 1, '2026-12-20 19:00:00', '2026-12-20 21:08:00', 15, 75000.00, 'SCHEDULED'),
(2, 2, 1, '2026-12-20 21:30:00', '2026-12-20 23:20:00', 15, 80000.00, 'SCHEDULED'),
(3, 1, 2, '2026-12-20 20:00:00', '2026-12-20 22:08:00', 15, 95000.00, 'SCHEDULED'),
(4, 3, 1, '2026-12-13 20:00:00', '2026-12-13 22:00:00', 15, 60000.00, 'SCHEDULED'),
(5, 3, 2, '2026-12-13 20:00:00', '2026-12-13 22:00:00', 15, 60000.00, 'SCHEDULED'),
(6, 3, 2, '2026-12-13 23:00:00', '2026-12-14 01:00:00', 15, 100000.00, 'SCHEDULED');

-- --------------------------------------------------------

--
-- Table structure for table `showtime_seats`
--

CREATE TABLE `showtime_seats` (
  `id` int(11) NOT NULL,
  `showtime_id` int(11) NOT NULL,
  `seat_id` int(11) NOT NULL,
  `status` enum('AVAILABLE','HOLDING','BOOKED') DEFAULT 'AVAILABLE',
  `held_by_user_id` int(11) DEFAULT NULL,
  `hold_expires_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `showtime_seats`
--

INSERT INTO `showtime_seats` (`id`, `showtime_id`, `seat_id`, `status`, `held_by_user_id`, `hold_expires_at`) VALUES
(1, 1, 1, 'AVAILABLE', NULL, NULL),
(2, 1, 2, 'AVAILABLE', NULL, NULL),
(3, 1, 3, 'BOOKED', 4, NULL),
(4, 1, 4, 'AVAILABLE', NULL, NULL),
(5, 1, 5, 'AVAILABLE', NULL, NULL),
(6, 1, 6, 'AVAILABLE', NULL, NULL),
(7, 1, 7, 'AVAILABLE', NULL, NULL),
(8, 1, 8, 'AVAILABLE', NULL, NULL),
(9, 1, 9, 'BOOKED', 4, NULL),
(10, 1, 10, 'AVAILABLE', NULL, NULL),
(11, 1, 11, 'AVAILABLE', NULL, NULL),
(12, 1, 12, 'AVAILABLE', NULL, NULL),
(13, 1, 13, 'AVAILABLE', NULL, NULL),
(14, 1, 14, 'AVAILABLE', NULL, NULL),
(15, 1, 15, 'BOOKED', 4, NULL),
(16, 1, 16, 'AVAILABLE', NULL, NULL),
(17, 1, 17, 'AVAILABLE', NULL, NULL),
(18, 1, 18, 'AVAILABLE', NULL, NULL),
(19, 2, 1, 'AVAILABLE', NULL, NULL),
(20, 2, 2, 'AVAILABLE', NULL, NULL),
(21, 2, 3, 'AVAILABLE', NULL, NULL),
(22, 2, 4, 'BOOKED', 4, NULL),
(23, 2, 5, 'BOOKED', 4, NULL),
(24, 2, 6, 'BOOKED', 4, NULL),
(25, 2, 7, 'AVAILABLE', NULL, NULL),
(26, 2, 8, 'AVAILABLE', NULL, NULL),
(27, 2, 9, 'AVAILABLE', NULL, NULL),
(28, 2, 10, 'BOOKED', 4, NULL),
(29, 2, 11, 'BOOKED', 4, NULL),
(30, 2, 12, 'BOOKED', 4, NULL),
(31, 2, 13, 'BOOKED', 4, NULL),
(32, 2, 14, 'BOOKED', 4, NULL),
(33, 2, 15, 'BOOKED', 2, NULL),
(34, 2, 16, 'BOOKED', 4, NULL),
(35, 2, 17, 'BOOKED', 4, NULL),
(36, 2, 18, 'BOOKED', 4, NULL),
(37, 3, 19, 'AVAILABLE', NULL, NULL),
(38, 3, 20, 'AVAILABLE', NULL, NULL),
(39, 3, 21, 'AVAILABLE', NULL, NULL),
(40, 3, 22, 'AVAILABLE', NULL, NULL),
(41, 3, 23, 'AVAILABLE', NULL, NULL),
(42, 3, 24, 'AVAILABLE', NULL, NULL),
(43, 3, 25, 'AVAILABLE', NULL, NULL),
(44, 3, 26, 'AVAILABLE', NULL, NULL),
(45, 3, 27, 'BOOKED', 4, NULL),
(46, 3, 28, 'BOOKED', 4, NULL),
(47, 3, 29, 'BOOKED', 4, NULL),
(48, 3, 30, 'BOOKED', 4, NULL),
(49, 3, 31, 'BOOKED', 4, NULL),
(50, 3, 32, 'BOOKED', 4, NULL),
(51, 3, 33, 'AVAILABLE', NULL, NULL),
(52, 3, 34, 'AVAILABLE', NULL, NULL),
(53, 3, 35, 'BOOKED', 4, NULL),
(54, 3, 36, 'BOOKED', 4, NULL),
(64, 4, 1, 'AVAILABLE', NULL, NULL),
(65, 4, 2, 'AVAILABLE', NULL, NULL),
(66, 4, 3, 'AVAILABLE', NULL, NULL),
(67, 4, 4, 'AVAILABLE', NULL, NULL),
(68, 4, 5, 'AVAILABLE', NULL, NULL),
(69, 4, 6, 'AVAILABLE', NULL, NULL),
(70, 4, 7, 'AVAILABLE', NULL, NULL),
(71, 4, 8, 'AVAILABLE', NULL, NULL),
(72, 4, 9, 'AVAILABLE', NULL, NULL),
(73, 4, 10, 'AVAILABLE', NULL, NULL),
(74, 4, 11, 'AVAILABLE', NULL, NULL),
(75, 4, 12, 'AVAILABLE', NULL, NULL),
(76, 4, 13, 'AVAILABLE', NULL, NULL),
(77, 4, 14, 'AVAILABLE', NULL, NULL),
(78, 4, 15, 'AVAILABLE', NULL, NULL),
(79, 4, 16, 'AVAILABLE', NULL, NULL),
(80, 4, 17, 'AVAILABLE', NULL, NULL),
(81, 4, 18, 'AVAILABLE', NULL, NULL),
(95, 5, 19, 'AVAILABLE', NULL, NULL),
(96, 5, 20, 'AVAILABLE', NULL, NULL),
(97, 5, 21, 'AVAILABLE', NULL, NULL),
(98, 5, 22, 'AVAILABLE', NULL, NULL),
(99, 5, 23, 'AVAILABLE', NULL, NULL),
(100, 5, 24, 'AVAILABLE', NULL, NULL),
(101, 5, 25, 'AVAILABLE', NULL, NULL),
(102, 5, 26, 'AVAILABLE', NULL, NULL),
(103, 5, 27, 'AVAILABLE', NULL, NULL),
(104, 5, 28, 'AVAILABLE', NULL, NULL),
(105, 5, 29, 'AVAILABLE', NULL, NULL),
(106, 5, 30, 'AVAILABLE', NULL, NULL),
(107, 5, 31, 'AVAILABLE', NULL, NULL),
(108, 5, 32, 'AVAILABLE', NULL, NULL),
(109, 5, 33, 'AVAILABLE', NULL, NULL),
(110, 5, 34, 'AVAILABLE', NULL, NULL),
(111, 5, 35, 'AVAILABLE', NULL, NULL),
(112, 5, 36, 'AVAILABLE', NULL, NULL),
(126, 6, 19, 'AVAILABLE', NULL, NULL),
(127, 6, 20, 'AVAILABLE', NULL, NULL),
(128, 6, 21, 'AVAILABLE', NULL, NULL),
(129, 6, 22, 'AVAILABLE', NULL, NULL),
(130, 6, 23, 'AVAILABLE', NULL, NULL),
(131, 6, 24, 'AVAILABLE', NULL, NULL),
(132, 6, 25, 'AVAILABLE', NULL, NULL),
(133, 6, 26, 'AVAILABLE', NULL, NULL),
(134, 6, 27, 'AVAILABLE', NULL, NULL),
(135, 6, 28, 'AVAILABLE', NULL, NULL),
(136, 6, 29, 'AVAILABLE', NULL, NULL),
(137, 6, 30, 'AVAILABLE', NULL, NULL),
(138, 6, 31, 'AVAILABLE', NULL, NULL),
(139, 6, 32, 'AVAILABLE', NULL, NULL),
(140, 6, 33, 'AVAILABLE', NULL, NULL),
(141, 6, 34, 'AVAILABLE', NULL, NULL),
(142, 6, 35, 'AVAILABLE', NULL, NULL),
(143, 6, 36, 'AVAILABLE', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `tickets`
--

CREATE TABLE `tickets` (
  `id` int(11) NOT NULL,
  `booking_id` int(11) NOT NULL,
  `showtime_id` int(11) NOT NULL,
  `seat_id` int(11) NOT NULL,
  `ticket_code` varchar(64) NOT NULL,
  `qr_payload` varchar(255) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `checkin_status` enum('UNUSED','CHECKED_IN','VOID') DEFAULT 'UNUSED',
  `checked_in_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tickets`
--

INSERT INTO `tickets` (`id`, `booking_id`, `showtime_id`, `seat_id`, `ticket_code`, `qr_payload`, `price`, `checkin_status`, `checked_in_at`) VALUES
(1, 1, 3, 27, 'CB-1-27-FEE85D', 'CINEBOOKING|TICKET:CB-1-27-FEE85D|SHOWTIME:3|SEAT:27', 120000.00, 'UNUSED', NULL),
(2, 1, 3, 28, 'CB-1-28-314BF1', 'CINEBOOKING|TICKET:CB-1-28-314BF1|SHOWTIME:3|SEAT:28', 120000.00, 'UNUSED', NULL),
(3, 1, 3, 29, 'CB-1-29-7DE579', 'CINEBOOKING|TICKET:CB-1-29-7DE579|SHOWTIME:3|SEAT:29', 120000.00, 'UNUSED', NULL),
(4, 1, 3, 30, 'CB-1-30-9357E5', 'CINEBOOKING|TICKET:CB-1-30-9357E5|SHOWTIME:3|SEAT:30', 120000.00, 'UNUSED', NULL),
(5, 2, 1, 3, 'CB-2-3-CFB874', 'CINEBOOKING|TICKET:CB-2-3-CFB874|SHOWTIME:1|SEAT:3', 75000.00, 'UNUSED', NULL),
(6, 2, 1, 9, 'CB-2-9-9593BA', 'CINEBOOKING|TICKET:CB-2-9-9593BA|SHOWTIME:1|SEAT:9', 100000.00, 'UNUSED', NULL),
(7, 2, 1, 15, 'CB-2-15-2FEB9E', 'CINEBOOKING|TICKET:CB-2-15-2FEB9E|SHOWTIME:1|SEAT:15', 135000.00, 'UNUSED', NULL),
(8, 3, 3, 35, 'CB-3-35-B5C0F6', 'CINEBOOKING|TICKET:CB-3-35-B5C0F6|SHOWTIME:3|SEAT:35', 155000.00, 'UNUSED', NULL),
(9, 3, 3, 36, 'CB-3-36-4D10AE', 'CINEBOOKING|TICKET:CB-3-36-4D10AE|SHOWTIME:3|SEAT:36', 155000.00, 'UNUSED', NULL),
(10, 4, 2, 4, 'CB-4-4-8CD8ED', 'CINEBOOKING|TICKET:CB-4-4-8CD8ED|SHOWTIME:2|SEAT:4', 80000.00, 'UNUSED', NULL),
(11, 4, 2, 10, 'CB-4-10-FF3EF3', 'CINEBOOKING|TICKET:CB-4-10-FF3EF3|SHOWTIME:2|SEAT:10', 105000.00, 'UNUSED', NULL),
(12, 4, 2, 16, 'CB-4-16-192C76', 'CINEBOOKING|TICKET:CB-4-16-192C76|SHOWTIME:2|SEAT:16', 140000.00, 'UNUSED', NULL),
(13, 6, 2, 11, 'CB-6-11-AA2ED3', 'CINEBOOKING|TICKET:CB-6-11-AA2ED3|SHOWTIME:2|SEAT:11', 105000.00, 'UNUSED', NULL),
(14, 6, 2, 12, 'CB-6-12-748AD8', 'CINEBOOKING|TICKET:CB-6-12-748AD8|SHOWTIME:2|SEAT:12', 105000.00, 'UNUSED', NULL),
(15, 6, 2, 17, 'CB-6-17-9578E4', 'CINEBOOKING|TICKET:CB-6-17-9578E4|SHOWTIME:2|SEAT:17', 140000.00, 'UNUSED', NULL),
(16, 6, 2, 18, 'CB-6-18-292974', 'CINEBOOKING|TICKET:CB-6-18-292974|SHOWTIME:2|SEAT:18', 140000.00, 'UNUSED', NULL),
(17, 7, 2, 15, 'CB-7-15-1FE600', 'CINEBOOKING|TICKET:CB-7-15-1FE600|SHOWTIME:2|SEAT:15', 140000.00, 'CHECKED_IN', '2026-12-11 02:35:59'),
(18, 8, 2, 5, 'CB-8-5-2F0A0D', 'CINEBOOKING|TICKET:CB-8-5-2F0A0D|SHOWTIME:2|SEAT:5', 80000.00, 'UNUSED', NULL),
(19, 8, 2, 6, 'CB-8-6-2B6B30', 'CINEBOOKING|TICKET:CB-8-6-2B6B30|SHOWTIME:2|SEAT:6', 80000.00, 'UNUSED', NULL),
(20, 8, 2, 13, 'CB-8-13-B7BEE7', 'CINEBOOKING|TICKET:CB-8-13-B7BEE7|SHOWTIME:2|SEAT:13', 140000.00, 'UNUSED', NULL),
(21, 8, 2, 14, 'CB-8-14-196610', 'CINEBOOKING|TICKET:CB-8-14-196610|SHOWTIME:2|SEAT:14', 140000.00, 'UNUSED', NULL),
(22, 9, 3, 31, 'CB-9-31-413F82', 'CINEBOOKING|TICKET:CB-9-31-413F82|SHOWTIME:3|SEAT:31', 155000.00, 'UNUSED', NULL),
(23, 9, 3, 32, 'CB-9-32-7D2443', 'CINEBOOKING|TICKET:CB-9-32-7D2443|SHOWTIME:3|SEAT:32', 155000.00, 'UNUSED', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('GUEST','MEMBER','STAFF','ADMIN') DEFAULT 'MEMBER',
  `expired_hold_streak` int(11) DEFAULT 0,
  `hold_blocked_until` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `password_hash`, `role`, `expired_hold_streak`, `hold_blocked_until`, `created_at`) VALUES
(1, 'Quan Tri Vien Rap', 'admin@cinema.vn', 'admin123', 'ADMIN', 0, NULL, '2026-12-10 18:42:20'),
(2, 'Nhan Vien Soat Ve 01', 'staff@cinema.vn', 'staff123', 'STAFF', 0, NULL, '2026-12-10 18:42:20'),
(3, 'Nguyen Van A', 'khach@cinema.vn', '123456', 'MEMBER', 0, NULL, '2026-12-10 18:42:20'),
(4, 'Tôn Đức Hoàng', 'duchoangton@gmail.com', '$2b$12$TqjU5DLjj/c8uEiQqpcJke4tX33e1ELpY69FPWP2tNT1zGSg1WHJm', 'MEMBER', 0, NULL, '2026-12-10 18:55:07');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `showtime_id` (`showtime_id`),
  ADD KEY `promo_code_id` (`promo_code_id`);

--
-- Indexes for table `booking_combos`
--
ALTER TABLE `booking_combos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `booking_id` (`booking_id`),
  ADD KEY `combo_id` (`combo_id`);

--
-- Indexes for table `cinemas`
--
ALTER TABLE `cinemas`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `combos`
--
ALTER TABLE `combos`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `movies`
--
ALTER TABLE `movies`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transaction_ref` (`transaction_ref`),
  ADD KEY `booking_id` (`booking_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `promo_codes`
--
ALTER TABLE `promo_codes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `rooms`
--
ALTER TABLE `rooms`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_cinema_room` (`cinema_id`,`name`);

--
-- Indexes for table `seats`
--
ALTER TABLE `seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_room_seat` (`room_id`,`seat_row`,`seat_number`);

--
-- Indexes for table `showtimes`
--
ALTER TABLE `showtimes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `movie_id` (`movie_id`),
  ADD KEY `room_id` (`room_id`);

--
-- Indexes for table `showtime_seats`
--
ALTER TABLE `showtime_seats`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_showtime_seat_state` (`showtime_id`,`seat_id`),
  ADD KEY `seat_id` (`seat_id`),
  ADD KEY `held_by_user_id` (`held_by_user_id`);

--
-- Indexes for table `tickets`
--
ALTER TABLE `tickets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ticket_code` (`ticket_code`),
  ADD UNIQUE KEY `uq_showtime_seat_ticket` (`showtime_id`,`seat_id`),
  ADD KEY `booking_id` (`booking_id`),
  ADD KEY `seat_id` (`seat_id`);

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
-- AUTO_INCREMENT for table `bookings`
--
ALTER TABLE `bookings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `booking_combos`
--
ALTER TABLE `booking_combos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `cinemas`
--
ALTER TABLE `cinemas`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `combos`
--
ALTER TABLE `combos`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `movies`
--
ALTER TABLE `movies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `promo_codes`
--
ALTER TABLE `promo_codes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `rooms`
--
ALTER TABLE `rooms`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `seats`
--
ALTER TABLE `seats`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

--
-- AUTO_INCREMENT for table `showtimes`
--
ALTER TABLE `showtimes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `showtime_seats`
--
ALTER TABLE `showtime_seats`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=157;

--
-- AUTO_INCREMENT for table `tickets`
--
ALTER TABLE `tickets`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`showtime_id`) REFERENCES `showtimes` (`id`),
  ADD CONSTRAINT `bookings_ibfk_3` FOREIGN KEY (`promo_code_id`) REFERENCES `promo_codes` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `booking_combos`
--
ALTER TABLE `booking_combos`
  ADD CONSTRAINT `booking_combos_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `booking_combos_ibfk_2` FOREIGN KEY (`combo_id`) REFERENCES `combos` (`id`);

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `payments_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `rooms`
--
ALTER TABLE `rooms`
  ADD CONSTRAINT `rooms_ibfk_1` FOREIGN KEY (`cinema_id`) REFERENCES `cinemas` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `seats`
--
ALTER TABLE `seats`
  ADD CONSTRAINT `seats_ibfk_1` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `showtimes`
--
ALTER TABLE `showtimes`
  ADD CONSTRAINT `showtimes_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movies` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `showtimes_ibfk_2` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `showtime_seats`
--
ALTER TABLE `showtime_seats`
  ADD CONSTRAINT `showtime_seats_ibfk_1` FOREIGN KEY (`showtime_id`) REFERENCES `showtimes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `showtime_seats_ibfk_2` FOREIGN KEY (`seat_id`) REFERENCES `seats` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `showtime_seats_ibfk_3` FOREIGN KEY (`held_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `tickets`
--
ALTER TABLE `tickets`
  ADD CONSTRAINT `tickets_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `tickets_ibfk_2` FOREIGN KEY (`showtime_id`) REFERENCES `showtimes` (`id`),
  ADD CONSTRAINT `tickets_ibfk_3` FOREIGN KEY (`seat_id`) REFERENCES `seats` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
