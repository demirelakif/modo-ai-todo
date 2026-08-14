# Components

Keep components reusable and driven by typed props. Use constants from `constants/` instead of new ad-hoc spacing or colors.

- Bottom sheets: use Gorhom `BottomSheetTextInput` and `BottomSheetScrollView`; keep keyboard/footer geometry stable.
- Timeline gestures: pass primitives across Reanimated `runOnJS`; never pass a full task object.
- During drag, visual translation must include programmatic scroll compensation.
- Calendar day status comes from typed callbacks; keep strip, month grid and agenda colors consistent.
- Goal wizard steps use one outer scroll and one stable bottom-sheet footer; never hide headings when the keyboard opens.
- All icon-only controls need an accessibility label.
- Azonix is brand-only; application text uses the platform system font.
