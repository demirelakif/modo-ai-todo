# Library adapters

Small adapters configure third-party libraries.

- Do not include credentials or user task content.
- Keep imports side-effect light and safe when optional configuration is absent.
- Provider-specific business logic belongs in `services/`, not here.
