import './kids.css';

export default function KidsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div data-theme="kids" className="flex flex-1 flex-col bg-background text-foreground">
      {children}
    </div>
  );
}
