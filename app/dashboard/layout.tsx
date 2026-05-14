import { Sidebar } from "@/components/layout/Sidebar";
import { Navbar } from "@/components/layout/Navbar";
import { DashboardProvider } from "@/components/layout/DashboardProvider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardProvider>
      <div className="flex h-screen overflow-hidden bg-background relative">
        {/* Subtle ambient lighting */}
        <div className="absolute top-[-15%] left-[-5%] w-[40%] h-[40%] bg-primary/6 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-15%] right-[-5%] w-[35%] h-[40%] bg-accent/4 blur-[100px] rounded-full pointer-events-none" />

        <div className="flex w-full h-full overflow-hidden relative z-10">
          {/* Sidebar hidden on mobile */}
          <div className="hidden md:block">
            <Sidebar />
          </div>
          <div className="flex flex-col flex-1 min-w-0 overflow-hidden h-full">
            <Navbar />
            <main className="flex-1 overflow-y-auto min-h-0">
              <div className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-[1600px] mx-auto">
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>
    </DashboardProvider>
  );
}

