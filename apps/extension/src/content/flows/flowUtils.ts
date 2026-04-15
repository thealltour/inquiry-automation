/**
 * flow / completion 계열에서 공통으로 쓰는 DOM 헬퍼.
 * executor 전용 로직은 `actions/domActionUtils` 에 두고, 여기서는 재노출·가시성 보조만 둔다.
 */
export { isElementVisible, sleep } from "../../background/dom/domUtils.js";
export {
  clickElement,
  clickFirstAvailableSelector,
  clickSelector,
  waitForAnySelector,
  waitForPageReloadSettled,
  waitForSelectorSafe,
  waitForTextAny,
} from "../actions/domActionUtils.js";
