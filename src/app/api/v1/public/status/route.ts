import { route } from "@/lib/server/http";
import { countUsers } from "@/lib/server/auth";
import { getAppSettings } from "@/lib/server/settings";

export const dynamic = "force-dynamic";

export const GET = route(
  async () => {
    const [settings, users] = await Promise.all([getAppSettings(), countUsers()]);
    return {
      appName: settings.appName,
      registrationMode: settings.registrationMode,
      needsSetup: users === 0,
      registrationOpen: users === 0 || settings.registrationMode !== "closed",
    };
  },
  { public: true },
);
