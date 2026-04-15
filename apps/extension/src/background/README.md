# background

## 역할

Extension service worker(백그라운드) 코드를 둡니다. 알람, 메시지 라우팅, API 호출 조율 등.

## 예정 코드

이벤트 리스너, 주기적 작업 트리거, content/popup과의 메시지 교환.

## 다른 폴더와의 관계

- `content`, `popup`, `options`: `chrome.runtime` 메시지로 연동
- `content` 하위(`core`, `reply-flow` 등): 비즈니스 흐름 위임
