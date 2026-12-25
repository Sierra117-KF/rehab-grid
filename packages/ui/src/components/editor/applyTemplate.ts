"use client";

import {
  PROJECT_TRANSITION_BUSY_MESSAGE,
  TEMPLATE_APPLY_SUCCESS,
  TEMPLATE_LOAD_ERROR,
} from "@rehab-grid/core/lib/constants";
import { useEditorStore } from "@rehab-grid/core/lib/store/useEditorStore";
import {
  type ImportOpenMode,
  type TemplateSource,
} from "@rehab-grid/core/types";
import {
  loadTemplate,
  loadUserTemplate,
} from "@rehab-grid/core/utils/template";
import { toast } from "sonner";

/**
 * テンプレート（公式・マイテンプレート）を読み込んで開き、結果をトーストで知らせる
 *
 * @remarks
 * ヘッダーのテンプレート選択モーダルと空のキャンバスの両方から使う。
 * 失敗してもトーストで知らせるだけで、例外は投げない
 *
 * @param templateId - テンプレートの ID
 * @param mode - new: 新しい指導箋として開く / overwrite: 現在の指導箋に上書き
 * @param source - official: 公式テンプレート / user: マイテンプレート
 */
export async function applyTemplate(
  templateId: string,
  mode: ImportOpenMode,
  source: TemplateSource
): Promise<void> {
  try {
    const result =
      source === "user"
        ? await loadUserTemplate(templateId)
        : await loadTemplate(templateId);
    const applied = await useEditorStore
      .getState()
      .openImportResult(result, mode);
    if (!applied) {
      toast.info(PROJECT_TRANSITION_BUSY_MESSAGE);
      return;
    }
    toast.success(TEMPLATE_APPLY_SUCCESS);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : TEMPLATE_LOAD_ERROR;
    toast.error(message);
  }
}
