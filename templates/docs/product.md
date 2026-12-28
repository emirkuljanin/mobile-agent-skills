# What to build

Agents read this instead of asking. When a request is vague, the closest entry here decides.

## The app in three sentences
<Who uses it, for what, and what it deliberately doesn't do.>

## Screens
### <Name>
- **Shows:** <in order, from top to bottom>
- **Empty:** <each reason, with its text>
- **Error:** <what the user can do>
- **Actions:** <button → what happens>
- **Android and iOS differ:** <on purpose, and why>

## Defaults
| Topic | Default |
|---|---|
| Units, date format | the phone's settings |
| Missing value | "—", never 0 |

## Libraries
- **Fine without asking:** <for example kotlinx, AndroidX; Apple's own frameworks>
- **Needs an ADR:** native code, a build plugin, crypto, storage of private data, replacing an approach
