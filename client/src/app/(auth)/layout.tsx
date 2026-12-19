export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col" id="main-content" tabIndex={-1}>
      {children}
    </div>
  );
}
