# Personal Expense Tracker

Kişisel harcamaları takip etmek, kategori ve bütçe limitleri yönetmek ve tekrarlayan harcama desenlerini analiz etmek için geliştirilmiş tam kapsamlı (full-stack) web uygulaması.

## Teknolojiler ve Mimari

- **Backend:** ASP.NET Core Web API, Entity Framework Core, SQL Server
- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4
- **Veritabanı Yaklaşımı:** Code-First ve Entity Framework Core Migrations (`.mdf`, `.ldf`, `.bak` dosyaları depoya dahil edilmez; veritabanı şeması migration'lar ile sıfırdan oluşturulur)

## Port ve Adres Bilgileri

- **Backend API:** `http://localhost:5055` (Swagger: `http://localhost:5055/swagger`)
- **Frontend Uygulaması:** `http://localhost:5173`

## Temel Özellikler

- Harcama ekleme, listeleme, düzenleme ve silme
- Kategori açma ve bütçe limiti yönetimi
- Dönemsel özet ve tekrarlayan harcama desenlerinin incelenmesi

## Kurulum ve Çalıştırma

### 1. Depoyu Klonla

git clone https://github.com/tnyylz/PersonalExpenseTracker.git
cd PersonalExpenseTracker

### 2. Veritabanı Bağlantısı ve Migration

SQL Server bağlantı dizesini (`DefaultConnection`) yerel ortamına göre yapılandır (örneğin `appsettings.Development.json` veya ortam değişkeni üzerinden), ardından backend proje klasöründe migration'ları uygula:

dotnet ef database update

### 3. Backend'i Başlat

Backend proje dizininde:

dotnet run --urls http://localhost:5055

### 4. Frontend'i Başlat

`frontend` klasöründe API adresini tanımla (`frontend/.env` dosyasına `VITE_API_BASE_URL=http://localhost:5055` ekle), bağımlılıkları kur ve geliştirme sunucusunu başlat:

cd frontend
npm install
npm run dev

PowerShell'de `npm.ps1` yürütme ilkesi engeli çıkarsa aynı oturumda `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` çalıştırılabilir; çakışan bir Vite süreci varsa `npx vite --bypass-lock` veya ilgili PID sonlandırma kullanılabilir.

## Masaüstünden Tek Tıkla Başlatma (`Baslat-HarcamaTakip.bat`)

Not Defteri ile masaüstüne Tüm Dosyalar (*.*) seçerek `Baslat-HarcamaTakip.bat` adıyla kaydedebilirsin:

@echo off
setlocal

set "ROOT_DIR=C:\Users\tunay\source\repos\PersonalExpenseTracker"
set "API_DIR=%ROOT_DIR%"
set "FRONT_DIR=%ROOT_DIR%\frontend"

echo Backend baslatiliyor (http://localhost:5055)...
start "PersonalExpenseTracker - API" cmd /k "cd /d ""%API_DIR%"" && dotnet run --urls http://localhost:5055"

echo Frontend baslatiliyor (http://localhost:5173)...
start "PersonalExpenseTracker - UI" cmd /k "cd /d ""%FRONT_DIR%"" && npm run dev -- --bypass-lock"

timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"
endlocal
