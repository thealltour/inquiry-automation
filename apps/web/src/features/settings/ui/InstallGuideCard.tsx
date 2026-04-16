"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/shared/ui/Badge";
import { SectionCard } from "@/shared/ui/SectionCard";
import { isStandaloneMode } from "@/shared/lib/pwa-runtime";

export function InstallGuideCard() {
  const currentUrl = typeof window !== "undefined" ? window.location.href : "/settings";
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(isStandaloneMode());
  }, []);

  return (
    <SectionCard
      title="PWA 설치 안내"
      description="iPhone Safari에서 홈 화면에 추가해 앱처럼 사용할 수 있습니다."
    >
      <div className="space-y-3 text-sm text-[var(--app-text)]">
        <div className="flex items-center gap-2">
          <Badge tone={standalone ? "success" : "info"}>
            {standalone ? "홈 화면 실행 중" : "Safari에서 실행 중"}
          </Badge>
        </div>

        <ol className="list-decimal space-y-2 pl-5">
          <li>Safari에서 현재 페이지를 엽니다.</li>
          <li>하단 공유 버튼을 탭합니다.</li>
          <li>`홈 화면에 추가`를 선택합니다.</li>
          <li>앱 이름을 확인한 뒤 추가합니다.</li>
        </ol>

        <div className="rounded-xl bg-slate-50 p-3 text-[var(--app-muted)]">
          먼저 API URL을 저장하고 Health 상태가 정상인지 확인한 뒤 홈 화면에 추가하는 것을 권장합니다.
        </div>

        <div className="text-[var(--app-muted)]">
          홈 화면에서 실행하면 주소창이 줄어들어 앱처럼 더 안정적으로 사용할 수 있습니다.
        </div>

        <div className="break-all text-[var(--app-muted)]">현재 접속 URL: {currentUrl}</div>
      </div>
    </SectionCard>
  );
}
