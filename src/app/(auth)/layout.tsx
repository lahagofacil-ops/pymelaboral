export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1F4E79] text-lg font-bold text-white">
            PL
          </div>
          <h1 className="text-2xl font-bold text-[#1F4E79]">PymeLaboral</h1>
          <p className="text-sm text-gray-500">
            Gestión laboral para PYMEs chilenas
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}
