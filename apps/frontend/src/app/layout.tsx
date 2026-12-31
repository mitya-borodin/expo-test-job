import './globals.css';
import Shell from '@/components/Shell';
export const metadata = { title: 'EXPIM · Управленческая аналитика' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
