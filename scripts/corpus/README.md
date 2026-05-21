# Corpus Pipeline

这个目录承载 OpenSpec 里要求的非 LLM 批量知识语料生成链路。

当前实现：

- `generate-corpus.mjs`
  - 使用固定 seed 的 `@faker-js/faker`
  - 先生成规范化记录，再按模板渲染为多种格式
  - 输出 `manifest.json` 和 `summary.json`
- `verify-corpus.mjs`
  - 校验总量、格式覆盖、manifest 与 summary 一致性
- `templates.mjs`
  - 集中维护模板、词池、分类和固定 seed

支持格式：

- Markdown `.md`
- Word `.docx`
- PowerPoint `.pptx`
- Excel `.xlsx`
- 图片 `.png`
- PDF `.pdf`

默认会在 `scripts/corpus/output/` 下生成 `1008` 个文档。

命令：

```bash
npm run corpus:generate
npm run corpus:verify
```

输出约定：

- `output/<format>/...`
- `output/manifest.json`
- `output/summary.json`

`manifest.json` 可直接作为后续知识入库或索引注册的输入元数据来源。
