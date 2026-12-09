import type { Metadata } from "next";
import { redirect } from "next/navigation";

import Profile from "@/components/profile/Profile";
import { getCurrentUserProfile } from "@/lib/current-user";

export const metadata: Metadata = {
  title: "Profile YTH | ระบบสารสนเทศบุคลากร โรงพยาบาลยางตลาด",
  description:
    "จัดการข้อมูลส่วนตัว ข้อมูลติดต่อ รูปโปรไฟล์ และรหัสผ่านของผู้ใช้ในระบบ YTH",
};

export const dynamic = "force-dynamic";

interface ProfilePageProps {
  params: Promise<{
    locale: string;
  }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { locale } = await params;
  const currentUser = await getCurrentUserProfile();

  if (!currentUser) {
    redirect(`/${locale}`);
  }

  return <Profile initialProfile={currentUser} />;
}
