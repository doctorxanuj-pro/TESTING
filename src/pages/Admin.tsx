import { AdminPanel } from "@/components/AdminPanel";
import { Footer } from "@/components/Footer";

export default function Admin() {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">
        <AdminPanel />
      </div>
      <Footer />
    </div>
  );
};