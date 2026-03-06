# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **Children's Literacy Newsletter Generator** (儿童识字小报生成系统) - a pure frontend application that generates AI-illustrated literacy learning materials for children aged 5-9.

### Core Workflow

```
User Input (Theme + Title) → Vocabulary Lookup → Prompt Construction → Nano Banana API → Image Generation
```

## Architecture

### Planned Structure (Single Page Application)

```
ertong/
├── index.html              # Main entry point
├── css/
│   └── style.css          # Styling (Tailwind CDN)
├── js/
│   ├── app.js             # Main application logic
│   ├── promptBuilder.js   # Constructs prompts from template
│   ├── vocabularyDB.js    # Loads and queries vocabulary data
│   └── nanoBananaAPI.js   # Nano Banana Pro API wrapper
├── data/
│   └── themes.json        # Predefined theme vocabulary database
└── ai-docs/
    ├── api-nano-bana-pro.md    # Nano Banana API reference
    └── prompt.md               # Prompt template specification
```

## Key Components

### 1. Vocabulary Database (`data/themes.json`)

Stores predefined themes with associated vocabulary words (pinyin + hanzi + category).

**Structure:**
```json
{
  "themes": [
    {
      "id": "supermarket",
      "name": "超市",
      "titles": ["《走进超市》", "《快乐购物》", "《超市探险》"],
      "vocabularies": [
        {"pinyin": "shōu yín yuán", "hanzi": "收银员", "category": "role"},
        {"pinyin": "huò jià", "hanzi": "货架", "category": "facility"},
        // ... 15-20 words per theme
      ]
    }
  ]
}
```

**Predefined Themes:** supermarket (超市), hospital (医院), park (公园), school (学校), zoo (动物园), traffic (交通)

### 2. Prompt Template (`ai-docs/prompt.md`)

Defines the complete prompt structure for generating children's literacy newsletters. Key sections:

- **Header**: Title area with cartoon style
- **Main Scene**: Central illustration with labeled objects
- **Vocabulary List**: 15-20 words with pinyin + hanzi labels
- **Style Parameters**: Children's book style, high saturation, warm tones

### 3. Nano Banana Pro API (`ai-docs/api-nano-bana-pro.md`)

**Endpoint:** `POST https://api.kie.ai/api/v1/jobs/createTask`

**Authentication:** `Authorization: Bearer {API_KEY}`

**Model:** `nano-banana-pro`

**Workflow:**
1. Create task → Get `taskId`
2. Poll status: `GET /api/v1/jobs/recordInfo?taskId={taskId}`
3. Wait for `state: "success"`
4. Extract image URLs from `resultJson`

**Recommended Parameters:**
- `aspect_ratio`: `"3:4"` (A4 portrait)
- `resolution`: `"2K"`
- `output_format`: `"png"`

## Prompt Construction Logic

The `promptBuilder.js` must:

1. Take theme, title, and vocabulary list as input
2. Categorize vocabularies into: `role`, `facility`, `item`, `environment`
3. Fill the template from `ai-docs/prompt.md`:
   - `{{主题/场景}}` → theme name
   - `{{标题}}` → title
   - `{{这里请列出你联想到的3-5个核心大词}}` → role + facility words
   - `{{这里请列出你联想到的5-8个常用物品词}}` → item words
   - `{{这里请列出你联想到的3-5个环境词}}` → environment words
4. Return complete Markdown-formatted prompt

## Adding New Themes

To add a new theme to `data/themes.json`:

1. Add 15-20 vocabulary words covering:
   - **Role** (角色): People in the scene
   - **Facility** (设施): Structures/equipment
   - **Item** (物品): Common objects
   - **Environment** (环境): Background elements
2. Provide 2-3 suggested titles
3. Each word must include pinyin with tone marks

## Important Constraints

- **No backend required**: Pure frontend, runs directly in browser
- **API Key storage**: Use localStorage for user's Nano Banana API key
- **CORS**: Nano Banana API must support CORS; otherwise a proxy is needed
- **Polling timeout**: Maximum 5 minutes for image generation
- **Vocabulary format**: Each word = `{pinyin, hanzi, category}`
