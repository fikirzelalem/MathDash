# Math Dash - Design Guidelines

## Design Approach

**Reference-Based Approach**: Drawing inspiration from successful gamified learning platforms like Duolingo and Kahoot, combined with modern casual puzzle game aesthetics. Focus on clarity, instant feedback, and motivating visual hierarchy that keeps players engaged during fast-paced gameplay.

## Core Design Principles

1. **Clarity First**: Math problems must be instantly readable with zero cognitive load
2. **Immediate Feedback**: Visual responses to actions happen within milliseconds
3. **Motivation Through Progress**: Score and difficulty progression clearly communicated
4. **Distraction-Free**: Clean interface that doesn't compete with the core gameplay

## Typography System

**Primary Font**: Poppins (Google Fonts) - Modern, geometric, highly legible
**Secondary Font**: Space Mono (Google Fonts) - For scores and timers

**Hierarchy**:
- Math Problems: text-6xl md:text-7xl, font-bold (massive, dominant)
- Timer Display: text-4xl, font-mono, font-bold
- Score Display: text-3xl, font-bold
- Answer Input: text-5xl, font-semibold (large enough for quick entry)
- Buttons: text-xl, font-semibold
- Instructions/Feedback: text-lg, font-medium
- Results Text: text-2xl for stats, text-sm for labels

## Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 8, 12, and 16 consistently
- Tight spacing: p-2, gap-2
- Standard spacing: p-4, gap-4, m-4
- Comfortable spacing: p-8, gap-8
- Section spacing: p-12, gap-12
- Large breaks: p-16

**Screen Structure**:
- Full viewport height game screen (h-screen)
- Centered content with max-w-4xl container
- Top bar (h-16): Timer (left) and Score (right)
- Central game area: Math problem and answer input
- Bottom area: Submit button and feedback messages

## Component Library

### Game Screen Layout
- **Top Stats Bar**: Fixed at top, flex justify-between
  - Timer: Circular progress indicator with countdown number
  - Current Score: Large number with "SCORE" label
  - Streak Indicator: Small badge showing consecutive correct answers
- **Main Problem Area**: Centered, taking 60% viewport height
  - Math equation displayed in massive text
  - Single-line answer input field below (w-64, centered)
  - Submit button below input (w-full on mobile, w-auto on desktop)
- **Feedback Zone**: Below main area, h-24 minimum for messages
  - Success/error messages appear here with icons
  - Next problem preview fades in after correct answer

### Start Screen
- **Welcome Panel**: Centered card (max-w-md)
  - Game title (text-5xl)
  - Tagline (text-xl)
  - Difficulty selector (3 large buttons in column: Easy/Medium/Hard)
  - Start Game button (w-full, text-2xl, py-6)
  - High scores display (if implemented)

### Results Screen
- **Stats Card**: Centered (max-w-2xl)
  - Final score (text-8xl, centered)
  - Grid of stats (2 columns on desktop, 1 on mobile)
    - Problems solved
    - Accuracy percentage
    - Average time per problem
    - Highest streak
  - Two action buttons side-by-side:
    - Play Again (primary)
    - Change Difficulty (secondary)

### Form Elements
- **Answer Input**: 
  - Large text field, border-4, rounded-2xl
  - Center-aligned text
  - Min height h-20
  - Focus state with prominent ring
  - Number input type for mobile keyboard optimization
- **Buttons**:
  - Primary: Large, rounded-xl, px-12 py-4
  - Secondary: Outlined variant, same sizing
  - All buttons: Transition-all duration-200

### Icons
Use Heroicons (CDN) consistently:
- Clock: Timer icon
- Trophy: Score/achievement icons
- Check Circle: Correct answers
- X Circle: Wrong answers
- Lightning: Streak indicator
- Star: Difficulty rating

## Animation Guidelines

**Use Sparingly - Only for Critical Feedback**:
- Correct answer: Gentle scale pulse on score (scale-105), duration-300
- Wrong answer: Horizontal shake on input field (2-3px), duration-200
- Timer warning: Subtle pulse when <10 seconds remain
- Score increment: Number count-up animation, duration-500
- Screen transitions: Simple fade, duration-300

**No Animations**:
- Avoid constant background motion
- No particle effects or confetti (distracting during gameplay)
- No elaborate button hover states beyond standard interaction feedback

## Responsive Behavior

**Mobile (base)**:
- Single column layout
- Math problem: text-5xl
- Answer input: Full width (w-full)
- Buttons: Stacked vertically, w-full
- Stats bar: Compressed with abbreviated labels

**Tablet (md:)** and **Desktop (lg:)**:
- Math problem: text-7xl
- Answer input: Fixed width (w-64)
- Buttons: Inline, auto width with generous padding
- Stats bar: Full labels with icons

## Accessibility

- All interactive elements min-height h-12 for touch targets
- Answer input has clear focus indicators (ring-4)
- Keyboard navigation supported (Enter to submit, Escape to pause)
- Timer and score always visible and high contrast
- Error messages appear with both visual and text feedback
- Screen reader announcements for score changes and feedback

## Images

**No Hero Image Required** - This is a game application focused on functionality. Interface should be clean with ample whitespace around core gameplay elements. Background can use subtle gradient or geometric pattern if desired, but content clarity is paramount.