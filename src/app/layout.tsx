import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PX MART ERP - HR 人力資源管理系統',
  description: '全聯（PX Mart）ERP 人力資源模組（5 張官方資料表：員工、排班、出勤、跨店支援、薪資）',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
