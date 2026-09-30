# Copy linter findings in lesson and practice content (2026-09-30)

`npm run copy:lint` scans `content/lessons/*.md` and `content/practices/*.md`. These files are owned by another teammate; findings are listed here until they are fixed in content.

| File | Line | Rule | Match |
|------|------|------|-------|
| content/lessons/lesson-01.md | 48 | you-missed | you missed |
| content/lessons/lesson-04.md | 46 | you-missed | you missed |
| content/lessons/lesson-05.md | 17 | you-will-feel | you will find |
| content/lessons/lesson-07.md | 38 | expect-results | expect to |
| content/lessons/lesson-07.md | 46 | you-missed | you missed |
| content/lessons/lesson-10.md | 46 | you-missed | you missed |
| content/lessons/lesson-13.md | 45 | you-will-feel | you will feel |
| content/lessons/lesson-13.md | 46 | you-missed | you missed |
| content/lessons/lesson-15.md | 17 | you-will-feel | you will notice |
| content/lessons/lesson-16.md | 45 | will-outcome | will make |
| content/lessons/lesson-16.md | 46 | you-missed | you missed |
| content/lessons/lesson-19.md | 47 | you-missed | you missed |
| content/lessons/lesson-22.md | 50 | you-missed | you missed |
| content/lessons/lesson-25.md | 50 | you-missed | you missed |
| content/lessons/lesson-29.md | 17 | you-will-feel | you will feel |
| content/lessons/lesson-29.md | 46 | you-will-feel | you will feel |
| content/lessons/lesson-31.md | 46 | you-missed | you missed |
| content/lessons/lesson-34.md | 44 | you-will-feel | you will feel |
| content/lessons/lesson-37.md | 47 | you-missed | you missed |
| content/lessons/lesson-40.md | 46 | you-missed | you missed |
| content/lessons/lesson-41.md | 41 | guarantee | guaranteed |
| content/lessons/lesson-43.md | 48 | you-missed | you missed |
| content/lessons/lesson-46.md | 49 | you-missed | you missed |

Until content is updated, CI `npm run check` will fail on `copy:lint`. Options for the team: fix lines in lesson files, or narrow lesson scan scope after content pass (not done in B1).
