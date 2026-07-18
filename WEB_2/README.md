# THÔNG TIN SINH VIÊN

| Thông tin | Chi tiết |
| :--- | :--- |
| **Sinh viên thực hiện** | Phan Thanh Đức Tín |
| **MSSV** | 2123110173 |
| **Lớp** | CCQ2311E |
| **Môn học** | Chuyên đề ứng dụng lập trình WEB 2 |

---

# HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ - SPORTZONE (MICROSERVICES)

Đồ án này trình bày cách xây dựng một hệ thống bán sản phẩm thể thao trực tuyến cho **SportZone** bằng kiến trúc **Microservices**. Dự án sử dụng nền tảng **Spring Boot**, **Spring Cloud** cho phía Backend và **React (Vite)** cho phía Frontend, kết hợp cùng các công nghệ hiện đại như **PostgreSQL**, **Redis** và **Apache Kafka**.

---

## 📌 Kiến Trúc Hệ Thống

Hệ thống tuân theo kiến trúc Microservices và định hướng sự kiện (Event-Driven Architecture), giao tiếp thông qua Kafka và định tuyến qua API Gateway.

```mermaid
graph TD
    Client[React Frontend] -->|Gửi Request| Gateway[Spring Cloud API Gateway]
  
    Gateway -->|/api/accounts/**| UserService[User Service]
    Gateway -->|/api/catalog/**| CatalogService[Product Catalog Service]
    Gateway -->|/api/shop/**| OrderService[Order Service]
    Gateway -->|/api/review/**| RecService[Recommendation Service]
  
    UserService & CatalogService & OrderService & RecService & PaymentService[Payment Service] & NotificationService[Notification Service] <-->|Đăng ký dịch vụ| Eureka[Eureka Server]
  
    OrderService -->|Sự kiện đặt hàng| Kafka[Apache Kafka]
    Kafka -->|Topic: order-events| PaymentService
    Kafka -->|Topic: order-events| NotificationService
  
    OrderService <-->|Cache Giỏ hàng| Redis[(Redis)]
    UserService & CatalogService & OrderService & RecService <-->|Lưu trữ CSDL| Postgres[(PostgreSQL)]
```

---

## 🛠️ Công Nghệ Áp Dụng

### 1. Phía Server (Backend)
- **Java 21 & Spring Boot 3.3.0**
- **Spring Cloud** (API Gateway, Eureka Server, OpenFeign)
- **Spring Data JPA & Hibernate**
- **Bảo mật:** JWT (JSON Web Token)

### 2. Phía Client (Frontend)
- **ReactJS (Vite)**
- **UI/UX:** Bootstrap 5, FontAwesome, CSS tuỳ chỉnh (SportZone Theme)
- **Call API:** Axios
- **Quản lý Phiên:** `sessionStorage` (Ngăn chặn lỗi ghi đè dữ liệu đăng nhập khi mở nhiều tab)

### 3. Cơ Sở Dữ Liệu & Middleware
- **PostgreSQL**: Lưu thông tin người dùng, đơn đặt hàng, sản phẩm thể thao, danh mục và đánh giá.
- **Redis**: Bộ nhớ đệm giúp quản lý giỏ hàng của người dùng với tốc độ cao.
- **Apache Kafka**: Xử lý các tác vụ bất đồng bộ như thanh toán và gửi thông báo.
- **Docker & Docker Compose**: Đóng gói và chạy các dịch vụ môi trường (Kafka, Redis, Zookeeper).

---

## 📂 Chi Tiết Các Microservices

| Tên Dịch vụ | Chức năng chính |
| :--- | :--- |
| **`eureka-server`** | Đóng vai trò là máy chủ Service Discovery, lưu trữ danh sách các service đang hoạt động. |
| **`api-gateway`** | Cổng giao tiếp duy nhất từ Frontend, định tuyến request đến đúng các service tương ứng ở Backend. |
| **`user-service`** | Quản lý việc đăng ký, đăng nhập, bảo mật JWT và thông tin tài khoản người dùng/admin. |
| **`product-catalog-service`** | Quản lý các mặt hàng thể thao, xử lý các nghiệp vụ thêm sửa xóa (CRUD) danh mục và sản phẩm. |
| **`order-service`** | Xử lý nghiệp vụ thêm vào giỏ hàng và tạo mới đơn đặt hàng sản phẩm thể thao. |
| **`product-recommendation-service`**| Quản lý nhận xét, đánh giá từ khách hàng và gợi ý sản phẩm thể thao. |
| **`payment-service`** | Lắng nghe Kafka event để xử lý giao dịch thanh toán khi có đơn đặt hàng mới. |
| **`notification-service`** | Lắng nghe Kafka event để tự động gửi thông báo cho khách hàng khi đặt hàng thành công. |

---

## 🌟 Chức Năng Nổi Bật

### Phân Hệ Khách Hàng (User)
- **Trang chủ & Danh mục:** Hiển thị danh mục thể thao như bóng đá, bóng rổ, cầu lông, gym, chạy bộ và bơi lội.
- **Tìm kiếm sản phẩm:** Xem chi tiết thông tin, mô tả, giá cả các sản phẩm thể thao.
- **Giỏ hàng trực tuyến:** Thêm sản phẩm và chỉnh sửa số lượng, dữ liệu đồng bộ cực nhanh nhờ Redis.
- **Đặt hàng & Theo dõi:** Chốt đơn hàng mượt mà (Đặt trước - Lấy ngay) và lưu lại lịch sử giao dịch.

### Phân Hệ Quản Trị Viên (Admin)
- **Quản lý sản phẩm:** CRUD danh mục thể thao, thêm mới sản phẩm, cập nhật trạng thái bán.
- **Quản lý Đơn hàng:** Xem và theo dõi trạng thái các đơn đặt sản phẩm của khách hàng.
- **Quản lý Tài khoản:** Xem danh sách khách hàng đã đăng ký tham gia trên hệ thống SportZone.

---

## 🚀 Hướng Dẫn Cài Đặt và Chạy Dự Án

### Yêu cầu hệ thống:
- Hệ máy đã cài đặt sẵn **Java 21** và **Node.js 18+**.
- **PostgreSQL** (Port `5432`).
- **Docker Desktop** để chạy Kafka và Redis.

### Bước 1: Chuẩn bị Cơ sở dữ liệu
Mở PostgreSQL và tạo một database trống mang tên `ecommerce_microservices_db`. Hệ thống dùng cấu hình mặc định (Tài khoản: `postgres` / Mật khẩu: `123456`). Khi chạy mã nguồn, Spring Boot sẽ tự động thiết lập các bảng.

### Bước 2: Khởi động Redis & Kafka (Docker)
Tại thư mục gốc của đồ án, mở terminal (hoặc PowerShell) và chạy lệnh:
```bash
docker-compose up -d
```

### Bước 3: Chạy các Backend Services
Sử dụng file script tiện ích `start-all.bat` đã được cấu hình sẵn để tự động bật đồng loạt tất cả các services (Eureka, Gateway, User, Catalog, Order...):
```powershell
.\start-all.bat
```
*(Chờ khoảng 1-2 phút để các cửa sổ dịch vụ chạy xong và đăng ký thành công trên Eureka)*

### Bước 4: Chạy giao diện Frontend
Mở một terminal khác, điều hướng vào thư mục `frontend`:
```bash
cd frontend
npm install
npm run dev
```
Cuối cùng, mở trình duyệt web và truy cập vào đường dẫn được hiển thị trên console (ví dụ: `http://localhost:5173` hoặc `http://localhost:5174`) để trải nghiệm ứng dụng với giao diện SportZone.
