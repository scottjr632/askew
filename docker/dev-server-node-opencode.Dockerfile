FROM node:22-bookworm-slim

WORKDIR /workspace

# Useful base tools for monorepos and git-based workflows.
RUN apt-get update && apt-get install -y --no-install-recommends \
  bash \
  ca-certificates \
  curl \
  git \
  openssh-client \
  && rm -rf /var/lib/apt/lists/*

# Enable pnpm/yarn via corepack and install OpenCode.
RUN corepack enable \
  && curl -fsSL https://raw.githubusercontent.com/opencode-ai/opencode/refs/heads/main/install | bash

# Railway build/start commands come from:
# - dev.install_command (build command)
# - dev.start_dev_command (start command)
# in askew.stack.toml for the selected dev service.
