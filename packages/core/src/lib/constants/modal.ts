/**
 * モーダル関連の定数
 */

/**
 * セキュリティモーダルの文面のバージョン
 *
 * @remarks
 * 同意したときのバージョンと異なる場合は、有効期限内でもモーダルを再表示する。
 * 利用者にもう一度確認してほしい変更を文面に加えたら、この値を上げる
 * （誤字の修正など、意味が変わらない変更では上げない）。
 */
export const SECURITY_DISCLAIMER_VERSION = "1";

/**
 * 同意の有効期限（ミリ秒）。30 日
 *
 * @remarks
 * 要配慮個人情報の入力禁止などを定期的に確認してもらうため、
 * 前回の同意からこの期間を過ぎたらモーダルを再表示する。
 */
export const SECURITY_DISCLAIMER_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * LocalStorage キー: 同意した文面のバージョン
 *
 * @remarks
 * ブラウザ全体で共有され、モーダルを再表示するかどうかの判定に使用される。
 */
export const SECURITY_DISCLAIMER_VERSION_KEY = "rehabgrid_disclaimer_version";

/**
 * LocalStorage キー: 同意タイムスタンプ
 *
 * @remarks
 * 最後にセキュリティモーダルに同意した時刻（Unix timestamp）を保存する。
 * 有効期限と、エディタを使ったことがあるかどうか（「続きから再開」の表示）の判定に使用される。
 */
export const SECURITY_DISCLAIMER_TIMESTAMP_KEY =
  "rehabgrid_disclaimer_timestamp";
