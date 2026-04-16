import { Page } from "@/shared/ui/Page";
import { SettingsPage as SettingsScreen } from "@/features/settings/ui/SettingsPage";

export default function SettingsRoutePage() {
  return (
    <Page
      title="설정"
      description="API URL 저장, 연결 확인, 디바이스 등록, 설치 안내를 한 화면에서 처리합니다."
    >
      <SettingsScreen />
    </Page>
  );
}
