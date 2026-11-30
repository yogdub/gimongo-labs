# Gimongo Labs

See the projects at [gimongo.com/labs](https://gimongo.com/labs/).

Shareable projects from [Gimongo](https://gimongo.com), the design studio led by Greg Wong. Methods and tools evolved from real studio work, released for anyone to use and adapt.

## Projects

| Project | What it is | Status |
| --- | --- | --- |
| [Gimongo Me](plugins/gimongo-me) | Two Claude skills: a phone-first studio session that proofs and publishes a site you own, and Press Check, a pre-publish review that catches drift | 0.1 beta |
| [Press Check](plugins/press-check) | A Claude skill for an editorial review before you publish: quality check, content alignment, one verdict and up to three fixes. Works on any site; also included in Gimongo Me | 0.1 beta |

## Install

**Claude Code:** add the catalog once, then install any project.
```
/plugin marketplace add yogdub/gimongo-labs
/plugin install gimongo-me@gimongo-labs
# or Press Check on its own:
/plugin install press-check@gimongo-labs
```

**Claude app or claude.ai:** download a project's zips from [Releases](https://github.com/yogdub/gimongo-labs/releases) and upload them in Settings, then Capabilities, then Skills.

## Contact

Issues and ideas: [GitHub Issues](https://github.com/yogdub/gimongo-labs/issues). Anything else: labs@gimongo.com.

Interested in professional design services for a site made with these tools, from a crit to hands-on polish? We'd be glad to hear from you at hello@gimongo.com.

## License

Created by Gimongo LLC. Written material is licensed under CC BY 4.0 and code under MIT unless a project says otherwise; see `LICENSE.md` and each project's folder. Provided as is, without warranty.
