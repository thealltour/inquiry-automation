# src/app

## 역할

HTTP 서버에서 사용하는 **앱 레벨 조립**을 둡니다. 모듈별 `*.routes.ts`를 합쳐 단일 라우트 테이블(`apiRouteDefs`)로 만들고, `handleApiRequest`에서 URL·쿼리·JSON 바디를 주입합니다.

## 파일

| 파일 | 설명 |
|------|------|
| `route-types.ts` | `RouteContext`, `RouteDef`, `RouteHandler` 타입 |
| `http-util.ts` | JSON 응답 헬퍼 |
| `routes.ts` | 라우트 순서 조립 + `handleApiRequest` |

## 다른 폴더와의 관계

- `main.ts`: `/health` 후 `handleApiRequest` 위임
- `modules/*`: 엔드포인트별 controller + routes 정의
- `common/dto`: 요청/응답 계약 타입
