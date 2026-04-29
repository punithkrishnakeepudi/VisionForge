# PROJECT CREATION PAGE DESIGN DOCUMENT
## Vision Forge — `/workspace/new` Route

**Document Version:** 1.0  
**Last Updated:** 2026-04-27  
**Scope:** Create new project page for Vision Forge  
**Reference Design:** Dark theme, step-by-step wizard, clean forms  
**Related Pages:** `/workspace` (back), `/workspace/[projectId]` (redirect on success)

---

## 1. OVERVIEW

The Project Creation page is the **onboarding point** for new datasets. Users:
- ✅ Enter project name & description
- ✅ Select project type (Detection, Segmentation, Classification)
- ✅ Configure initial settings (image dimensions, etc.)
- ✅ Upload initial images (optional)
- ✅ Create local project directory & config
- ✅ Get redirected to project dashboard

**Design Philosophy:**
- **Multi-step wizard** (optional: single-page form)
- Dark, minimal aesthetic
- Form validation with clear error messages
- Progress indicator
- Cancel/back navigation
- Local-first (no cloud, no API calls except local FS)

---

## 2. PAGE HIERARCHY & STRUCTURE

### Option A: Single-Page Form (Recommended for MVP)

```
Create New Project (/workspace/new)
├── Navigation Header
├── Page Title & Description
├── Form Container
│   ├── Project Name Input
│   ├── Description Textarea
│   ├── Project Type Selector (Radio/Tabs)
│   ├── Image Dimensions (Optional)
│   ├── Initial Images Upload (Optional)
│   └── Action Buttons (Create / Cancel)
└── Footer
```

### Option B: Multi-Step Wizard (Future Enhancement)

```
Step 1: Basic Info
  ├── Project Name
  ├── Description
  └── [Next →]

Step 2: Project Type
  ├── Detection / Segmentation / Classification
  └── [Next →]

Step 3: Settings (Optional)
  ├── Image Dimensions
  ├── Advanced Options
  └── [Create]

Step 4: Upload Images (Optional)
  ├── Drag-drop zone
  └── [Complete]
```

**Recommendation:** Start with **Option A** (single-page form) for V1, upgrade to wizard in V1.1

---

## 3. DETAILED SECTION BREAKDOWN

### 3.1 NAVIGATION HEADER

**Component:** `<Header />`  
**Style:** Consistent with app-wide header  
**Height:** 64px  
**Navigation:**

```
┌──────────────────────────────────────────────────┐
│  [← Back]  Create New Project    ⌘K  Settings   │
└──────────────────────────────────────────────────┘
```

**Elements:**

| Element | Type | Action |
|---------|------|--------|
| Back Arrow | Link | Navigate to `/workspace` |
| Title | Text | Current page indicator |
| Command Palette | Trigger | Open ⌘K |
| Settings | Link | Navigate to settings |

**Responsive:**
- Desktop: All elements visible
- Mobile: Back arrow + title only (settings moved to menu)

---

### 3.2 PAGE TITLE & DESCRIPTION

**Component:** `<PageHeader />`  
**Layout:** Centered  
**Padding:** 40px top

```
Create New Project
─────────────────────────────────────────
Set up a new computer vision project.
Give it a name, choose your annotation type,
and start building your dataset.
```

**Typography:**
- **Title:** `text-4xl`, `font-bold`, White
- **Divider:** `border-top: 1px solid rgba(124, 58, 237, 0.2)`
- **Subtitle:** `text-lg`, `text-gray-400`, Line-height: 1.6

---

### 3.3 FORM CONTAINER

**Component:** `<ProjectCreationForm />`  
**Layout:** Centered, max-width: 600px  
**Background:** `rgba(124, 58, 237, 0.05)`  
**Border:** `1px solid rgba(124, 58, 237, 0.2)`  
**Border-radius:** 12px  
**Padding:** 40px  
**Margin:** 40px auto  

```
┌────────────────────────────────────────────┐
│                                            │
│  [Form Fields]                             │
│                                            │
│  [Create Project] [Cancel]                 │
└────────────────────────────────────────────┘
```

---

#### 3.3.1 PROJECT NAME INPUT

**Component:** `<TextField />`  
**Label:** "Project Name *" (required)  
**Placeholder:** "e.g., Kitchen Object Detection"  
**Type:** `text`  
**Max Length:** 100 characters

**Field Design:**
```
Project Name *
┌─────────────────────────────────────────┐
│ Kitchen Object Detection                │
└────────────────────────────────────────��┘
Must be unique within your workspace.
```

**Styling:**
- **Input Background:** `#0F0F1E` (dark)
- **Border:** `1px solid rgba(124, 58, 237, 0.3)`
- **Border-radius:** 8px
- **Padding:** 12px 16px
- **Font:** `text-base`

**Interactions:**
- **Focus:** Border glows purple, shadow appears
- **Hover:** Border brightens slightly
- **Error:** Border turns red, error message appears below

**Validation:**
- ✅ Required (min 1 char)
- ✅ Max 100 characters
- ✅ Alphanumeric + spaces, hyphens, underscores allowed
- ✅ No special characters (`!@#$%^&*()`)
- ⚠️ Show warning if name already exists in workspace

**Error Messages:**
```
❌ Project name is required.
❌ Project name too long (max 100 characters).
❌ Project name already exists. Choose a different name.
❌ Project name contains invalid characters.
```

---

#### 3.3.2 PROJECT DESCRIPTION

**Component:** `<TextareaField />`  
**Label:** "Description (Optional)"  
**Placeholder:** "Describe your dataset, objects to detect, etc."  
**Type:** `textarea`  
**Rows:** 4  
**Max Length:** 500 characters

**Field Design:**
```
Description (Optional)
┌──────────────────────────────────────────┐
│ Objects found in kitchen: cups, plates,  │
│ utensils, etc. Images from various       │
│ angles and lighting conditions.          │
│                                          │
└──────────────────────────────────────────┘
0 / 500 characters
```

**Styling:**
- Same as Project Name input
- Min-height: 120px
- Font: `text-base`, line-height: 1.6
- Character counter: `text-sm`, `text-gray-500`

**Interactions:**
- Auto-expand textarea on focus (optional)
- Show character count (e.g., "145 / 500")
- Character count color changes at 80% (warning yellow)

---

#### 3.3.3 PROJECT TYPE SELECTOR

**Component:** `<RadioGroup />` or `<TabSelector />`  
**Label:** "Annotation Type *" (required)  
**Options:** 3 radio buttons or tabs

**Field Design (Option A: Radio Buttons):**
```
Annotation Type *

⦿ Object Detection
  Annotate bounding boxes for object detection.
  Best for: Cars, people, animals, etc.

⊙ Instance Segmentation
  Trace polygon masks for pixel-level precision.
  Best for: Complex shapes, precise boundaries.

⊙ Image Classification
  Classify entire images into categories.
  Best for: Scene types, quality checks.
```

**Field Design (Option B: Tab Selector - Recommended):**
```
Annotation Type *

┌────────────────┬────────────────┬────────────────┐
│ 🎯 Detection   │ 🎨 Segmentation│ 📁 Classification│
├────────────────┼────────────────┼────────────────┤
│ Annotate       │ Trace polygon  │ Classify       │
│ bounding boxes │ masks for      │ entire images  │
│ for objects.   │ precision.     │ into categories│
│ Best for:      │ Best for:      │ Best for:      │
│ Cars, people   │ Complex shapes │ Scene types    │
└────────────────┴────────────────┴────────────────┘
```

**Styling:**
- **Tab Style:**
  - **Width:** 33% each (equal)
  - **Background (Inactive):** `rgba(124, 58, 237, 0.05)`
  - **Background (Active):** `rgba(124, 58, 237, 0.2)`
  - **Border:** `1px solid rgba(124, 58, 237, 0.2)`
  - **Border-radius (Outer):** 8px
  - **Padding:** 20px

- **Icon Style:**
  - Size: 32px
  - Color: Purple for active, gray for inactive

- **Text:**
  - **Title:** `text-lg`, `font-semibold`, White
  - **Description:** `text-sm`, `text-gray-500`, Line-height: 1.4

**Interactions:**
- Click tab: Select type (highlight border + background)
- Active indicator: Bottom border glow (animated)
- Hover: Subtle background change

**Validation:**
- ✅ One type must be selected
- ❌ Error if user tries to submit without selection

---

#### 3.3.4 IMAGE DIMENSIONS (Optional Advanced)

**Component:** `<DimensionSelector />` or `<Select />`  
**Label:** "Image Dimensions (Optional - will auto-detect)"  
**Options:** Presets + custom

**Field Design:**
```
Image Dimensions (Optional)

Presets:
┌─────────────┬──────────────┬──────────────┐
│ 640 × 480   │ 1280 × 720   │ 1920 × 1080  │
└─────────────┴──────────────┴──────────────┘

Or specify custom:
Width:  [   ] px    Height: [   ] px
```

**Styling:**
- **Preset Buttons:** Small rounded buttons, purple accent when selected
- **Input Fields:** Same as text inputs
- **Lock Icon:** Click to lock aspect ratio (toggle)

**Functionality:**
- Presets are common image dimensions
- Auto-detect on first image upload (default behavior)
- Optional for advanced users
- Will be overridden per-image on upload

**Validation:**
- Dimensions between 256 × 256 and 4096 × 4096
- Numbers only
- Warn if unusual (e.g., 10000 × 10000)

---

#### 3.3.5 INITIAL IMAGES UPLOAD (Optional)

**Component:** `<ImageUploadZone />`  
**Label:** "Upload Initial Images (Optional)"  
**Type:** Drag-drop zone + file picker

**Field Design:**
```
Upload Initial Images (Optional)

┌────────────────────────────────────────┐
│  📁 Drag images here or click to browse│
│                                        │
│  Supported: JPG, PNG, WebP (max 50MB) │
│                                        │
│         [Select Files]                 │
│                                        │
│  💡 Tip: Upload later in Dataset tab   │
└────────────────────────────────────────┘

Selected: 0 files (0 MB / 50 MB limit)
```

**Styling:**
- **Border:** Dashed `1px solid rgba(124, 58, 237, 0.5)`
- **Background:** `rgba(124, 58, 237, 0.02)`
- **Border-radius:** 8px
- **Padding:** 40px
- **Text:** Centered, `text-gray-400`

**Interactions:**
- **Hover:** Border becomes solid, background lightens
- **Drag Enter:** Border glows, background highlights
- **Drop:** Files validate and show in list below
- **Click:** Open native file picker

**Validation:**
- ✅ Supported formats: JPG, PNG, WebP, TIFF
- ✅ Max file size: 50 MB per image
- ✅ Total upload: 500 MB limit (or configurable)
- ❌ Error on unsupported format: "File format not supported. Use JPG, PNG, or WebP."
- ❌ Error on oversized file: "Image too large. Max 50 MB per file."

**Upload Progress:**
```
Uploading... 3 / 5 images

[████████░░] 65%

Kitchen_001.jpg ✓
Kitchen_002.jpg ✓
Kitchen_003.jpg → 24%
Kitchen_004.jpg ⏳
Kitchen_005.jpg ⏳
```

**After Upload:**
```
✓ Successfully uploaded 5 images (12.3 MB)

[x] Kitchen_001.jpg     (2.1 MB)
[x] Kitchen_002.jpg     (2.2 MB)
[x] Kitchen_003.jpg     (2.0 MB)
[x] Kitchen_004.jpg     (2.5 MB)
[x] Kitchen_005.jpg     (2.5 MB)

[Clear All] or individually remove with [x]
```

---

#### 3.3.6 ACTION BUTTONS

**Component:** `<FormActions />`  
**Layout:** Flex, space-between  
**Padding:** 40px top (above buttons)

```
[Cancel]                          [Create Project →]
```

**Button Styles:**

**Cancel Button (Secondary):**
- **Background:** Transparent
- **Border:** `1px solid rgba(124, 58, 237, 0.3)`
- **Text:** White, `font-semibold`
- **Padding:** 12px 32px
- **Hover:** Background `rgba(124, 58, 237, 0.1)`
- **Click:** Navigate to `/workspace`

**Create Project Button (Primary CTA):**
- **Background:** Purple (`#7C3AED`)
- **Text:** White, `font-semibold`
- **Icon:** Right arrow
- **Padding:** 12px 40px
- **Hover:** Glow effect, scale(1.05)
- **Click:** Validate form, create project, upload images, redirect
- **Loading State:** Show spinner, disable button, text: "Creating..."

**Keyboard Shortcuts:**
- `Escape` → Cancel
- `Enter` (when on input) → Focus next field
- `Cmd+Enter` / `Ctrl+Enter` → Submit (if form is valid)

---

### 3.4 FORM VALIDATION & ERROR HANDLING

**Validation Timing:**
1. **On Blur:** Single field validation
2. **On Submit:** Full form validation

**Validation Flow:**

```
User fills form
  ↓
[Create Project] clicked
  ↓
Validate all fields
  ↓
If errors: Show error messages, highlight fields
  ↓
If valid: Create project directory, save config, upload images
  ↓
Redirect to /workspace/[projectId]
```

**Error Display:**
- Highlight input border red
- Show error message below field: `text-sm`, `text-red-400`
- Show toast notification (top-right) with summary

**Error Example:**
```
┌──────────────────────────────────────────┐
│ ❌ Please fix errors before creating:   │
│  • Project name is required             │
│  • Annotation type must be selected     │
└──────────────────────────────────────────┘
```

---

### 3.5 SUCCESS STATE & REDIRECT

**After successful creation:**

1. Show success toast: `"✓ Project created successfully!"`
2. Show brief loading indicator: `"Initializing project..."`
3. Redirect to project dashboard: `/workspace/[projectId]`
4. Redirect delay: ~500ms (enough to see success message)

**Filesystem Actions:**
```
Create:
~/.visionforge/projects/{projectId}/
  ├── config.json              (project metadata)
  ├── images/                  (uploaded images if any)
  ├── annotations/             (empty initially)
  │   ├── vf/
  │   ├── yolo/
  │   └── coco/
  ├── metadata/                (empty initially)
  │   ├── classes.json
  │   └── splits.json
  └── exports/                 (empty initially)
```

**config.json Structure:**
```json
{
  "id": "uuid-v4",
  "name": "Kitchen Object Detection",
  "description": "Objects in kitchen scenes",
  "type": "detection",
  "createdAt": "2026-04-27T15:30:00Z",
  "updatedAt": "2026-04-27T15:30:00Z",
  "imageCount": 5,
  "annotationCount": 0,
  "settings": {
    "imageSize": { "width": 1280, "height": 720 },
    "defaultFormat": "yolo"
  }
}
```

---

## 4. FORM STATE MANAGEMENT

**Using React Hook Form + Zod Validation:**

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

// Validation schema
const projectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(100, 'Project name too long')
    .regex(/^[a-zA-Z0-9\s\-_]+$/, 'Invalid characters'),
  description: z.string().max(500).optional(),
  type: z.enum(['detection', 'segmentation', 'classification']),
  width: z.number().min(256).max(4096).optional(),
  height: z.number().min(256).max(4096).optional(),
  images: z.array(z.instanceof(File)).optional(),
});

type ProjectFormData = z.infer<typeof projectSchema>;

export const ProjectCreationForm = () => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
  });

  const onSubmit = async (data: ProjectFormData) => {
    // Create project logic
    await createProject(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  );
};
```

---

## 5. RESPONSIVE DESIGN

### Breakpoints

| Breakpoint | Width | Adjustments |
|-----------|-------|------------|
| Mobile | 320–599px | Single column, full-width inputs, stacked buttons |
| Tablet | 600–1023px | Moderate padding, slightly wider form |
| Desktop | 1024px+ | Centered form, max-width 600px |

### Mobile Adjustments

- **Form Container:** Max-width: 100%, padding: 20px
- **Inputs:** Full width, larger touch targets (48px height)
- **Buttons:** Full width, stacked vertically
- **Upload Zone:** Larger drag target (150px min-height)
- **Tabs:** Stack vertically if needed (show as full-width buttons)

---

## 6. ANIMATIONS

### Form Load Animation
```
On page load:
  Form fade in + slide up
  Duration: 400ms
  Timing: ease-out
```

### Input Focus Animation
```
On input focus:
  Border glow (purple)
  Shadow appears
  Duration: 200ms
```

### Upload Progress Animation
```
Progress bar:
  Fill animation from 0 to current %
  Duration: 300ms
  Smooth easing
```

### Success Notification
```
Toast animation:
  Slide in from top-right
  Duration: 300ms
  Auto-dismiss after 4s
```

---

## 7. ACCESSIBILITY

### WCAG 2.1 AA Compliance

#### Keyboard Navigation
- `Tab` → Move to next field
- `Shift+Tab` → Move to previous field
- `Enter` → Submit form (when on last field)
- `Escape` → Cancel (goes back)

#### Focus Management
- Visible focus ring on all inputs
- Focus trap within form (Tab loops at last field)
- Focus restoration on modal close

#### ARIA Labels
```html
<input
  aria-label="Project name"
  aria-required="true"
  aria-describedby="name-error"
/>
<span id="name-error" role="alert">
  {errors.name?.message}
</span>
```

#### Color Contrast
- Text on background meets 4.5:1 ratio
- Error messages in red (also show icon)
- Don't rely on color alone

#### Screen Reader Support
- Label each input: `<label htmlFor="name">`
- Error messages: `role="alert"`
- Upload zone: Descriptive text
- Progress: Live updates with `aria-live="polite"`

---

## 8. IMPLEMENTATION CHECKLIST

### Phase 1: Form Structure (Days 1-2)
- [ ] Setup form component with React Hook Form
- [ ] Create input components (TextField, TextareaField)
- [ ] Implement project type selector (tabs)
- [ ] Add form validation (Zod schema)
- [ ] Create action buttons

### Phase 2: File Upload (Days 3-4)
- [ ] Build drag-drop zone component
- [ ] Implement file picker
- [ ] Add file validation (format, size)
- [ ] Show upload progress
- [ ] Handle upload errors

### Phase 3: Backend Integration (Days 5-6)
- [ ] Create API endpoint: `POST /api/projects`
- [ ] Implement filesystem directory creation
- [ ] Save config.json
- [ ] Handle image upload to local storage
- [ ] Error handling & logging

### Phase 4: UI/UX Polish (Days 7-8)
- [ ] Add animations (Framer Motion)
- [ ] Implement success redirect
- [ ] Mobile responsiveness testing
- [ ] Accessibility audit (axe)
- [ ] Cross-browser testing

---

## 9. FILE STRUCTURE

```
apps/web/src/
├── app/
│   └── workspace/
│       ├── new/
│       │   └── page.tsx              # Main creation page
│       └── layout.tsx
├── components/
│   ├── workspace/
│   │   ├── ProjectCreationForm.tsx
│   │   ├── FormFields/
│   │   │   ├── ProjectNameField.tsx
│   │   │   ├── DescriptionField.tsx
│   │   │   ├── ProjectTypeSelector.tsx
│   │   │   ├── DimensionSelector.tsx
│   │   │   └── ImageUploadZone.tsx
│   │   ├── FormActions.tsx
│   │   └── SuccessRedirect.tsx
│   ├── global/
│   │   ├── Header.tsx
│   │   └── Toast.tsx
│   └── ui/
│       ├── TextField.tsx
│       ├── TextareaField.tsx
│       ├── RadioGroup.tsx
│       ├── TabSelector.tsx
│       ├── Button.tsx
│       └── UploadZone.tsx
├── hooks/
│   ├── useProjectCreation.ts
│   └── useFileUpload.ts
├── services/
│   ├── projectService.ts
│   ├── filesystemService.ts
│   └── uploadService.ts
├── validators/
│   └── projectSchema.ts
└── types/
    └── project.ts
```

---

## 10. API CONTRACTS

### POST /api/projects

**Request (Multipart Form Data):**
```
POST /api/projects
Content-Type: multipart/form-data

name=Kitchen+Detection
description=Objects+in+kitchen+scenes
type=detection
width=1280
height=720
images=[file1.jpg, file2.jpg, ...]
```

**Response (Success - 201):**
```json
{
  "success": true,
  "projectId": "uuid-v4",
  "name": "Kitchen Object Detection",
  "type": "detection",
  "createdAt": "2026-04-27T15:30:00Z",
  "imagesUploaded": 5,
  "message": "Project created successfully"
}
```

**Response (Error - 400):**
```json
{
  "success": false,
  "error": "Project name already exists",
  "code": "PROJECT_EXISTS",
  "statusCode": 400
}
```

**Response (Error - 500):**
```json
{
  "success": false,
  "error": "Failed to create project directory",
  "code": "FS_ERROR",
  "statusCode": 500
}
```

---

## 11. ERROR SCENARIOS

### Scenario 1: Project Name Already Exists
```
❌ Project name already exists.
Choose a different name.

Suggestions:
• Kitchen Detection v2
• Kitchen Objects
• Kitchen Dataset
```

### Scenario 2: Insufficient Disk Space
```
❌ Not enough disk space.
Need 500 MB free, but only 200 MB available.
```

### Scenario 3: Upload Failure
```
❌ Failed to upload images.
Please check your files and try again.

Details: Kitchen_004.jpg (4.2 GB too large)
```

### Scenario 4: Network Error (Rare)
```
⚠️ Project created, but images failed to upload.

You can:
  • Upload images later in the Dataset tab
  • Retry uploads now
```

---

## 12. FUTURE ENHANCEMENTS

### V1.1
- [ ] Multi-step wizard UI option
- [ ] Project templates (pre-configured)
- [ ] Batch file upload with progress
- [ ] Duplicate existing project
- [ ] Project settings import/export

### V1.2
- [ ] AI-powered project suggestions (based on images)
- [ ] Cloud project import (convert from Roboflow, etc.)
- [ ] Collaborative project creation
- [ ] Project visibility / sharing options

### V1.3
- [ ] Project versioning
- [ ] Clone project with annotations
- [ ] Project archiving
- [ ] Bulk project creation (CLI)

---

## 13. BEST PRACTICES

### Form UX
1. ✅ Validate on blur, not on keystroke (avoid annoying red borders)
2. ✅ Show validation errors below inputs (not in tooltips)
3. ✅ Provide clear, actionable error messages
4. ✅ Use placeholders + labels (both)
5. ✅ Save form state in browser (localStorage) for recovery

### File Upload
1. ✅ Show upload progress (not just spinner)
2. ✅ Allow users to cancel uploads
3. ✅ Retry failed uploads automatically
4. ✅ Validate files before upload (client-side)
5. ✅ Clear error state on successful retry

### Performance
1. ✅ Debounce project name uniqueness check (500ms)
2. ✅ Lazy-load upload zone component
3. ✅ Optimize image thumbnails (WEBP, small size)
4. ✅ Stream large file uploads (don't load all in memory)

---

## 14. CONCLUSION

The Project Creation page is the **entry point** for all Vision Forge projects. It must:
- **Be fast:** Form loads instantly, validation is responsive
- **Be clear:** Help users make decisions (type selector with descriptions)
- **Be reliable:** Handle errors gracefully, provide recovery paths
- **Be local-first:** All data stays on user's machine

By combining a clean form UI with smart validation and optional file upload, we make it easy for developers to create their first project in <2 minutes.

---

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-04-27 | System Architect | Initial comprehensive design doc |
