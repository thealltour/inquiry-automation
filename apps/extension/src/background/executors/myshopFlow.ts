import type { FlowStep } from "./flowExecutor.js";

/**
 * PR 예시와 동일한 **데모 셀렉터** (로컬 테스트 HTML 등).
 * 실제 네이버 로그인은 `buildNaverLoginFlow` 사용.
 */
export const myshopFlow: FlowStep[] = [
  { type: "waitForSelector", selector: "#login-button", timeoutMs: 8000 },
  { type: "click", selector: "#login-button" },
  { type: "waitForSelector", selector: "#input-id", timeoutMs: 8000 },
  { type: "type", selector: "#input-id", value: "test_id" },
  { type: "type", selector: "#input-password", value: "test_pw" },
  { type: "click", selector: "#submit-button" },
];

/**
 * 네이버 공통 로그인(nid) DOM — 셀렉터는 사이트 변경 시 조정 필요.
 * id 입력: `#id`, pw: `#pw`, 제출: `button[type=submit]` 우선.
 */
export function buildNaverLoginFlow(loginId: string, loginPassword: string): FlowStep[] {
  return [
    { type: "waitForSelector", selector: "#id", timeoutMs: 10_000 },
    { type: "type", selector: "#id", value: loginId },
    { type: "type", selector: "#pw", value: loginPassword },
    {
      type: "click",
      selector: 'button[type="submit"], input[type="submit"], [id="log.login"], .btn_login',
    },
  ];
}

export type MyshopFlowProfile = "demo" | "naver";

export function buildMyshopFlow(
  payload: Record<string, unknown> | undefined,
  profile: MyshopFlowProfile
): FlowStep[] {
  if (profile === "demo") {
    const id = String(payload?.loginId ?? payload?.test_id ?? "test_id");
    const pw = String(payload?.loginPassword ?? payload?.test_pw ?? "test_pw");
    return myshopFlow.map((step) => {
      if (step.type === "type" && step.selector === "#input-id") {
        return { ...step, value: id };
      }
      if (step.type === "type" && step.selector === "#input-password") {
        return { ...step, value: pw };
      }
      return step;
    });
  }
  const loginId = String(payload?.loginId ?? payload?.id ?? "").trim();
  const loginPassword = String(payload?.loginPassword ?? payload?.password ?? "").trim();
  return buildNaverLoginFlow(loginId, loginPassword);
}
