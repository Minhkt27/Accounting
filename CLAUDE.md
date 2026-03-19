> *## MCP & Context Optimization*
> * **Priority Tooling**: Always prioritize using the `serena` MCP server for context gathering, project indexing, and code search.
> * **Token Efficiency**: Before reading multiple files manually with `ls` or `cat`, use `serena`'s search/indexing tools to identify and fetch only the relevant code snippets.
> * **Commands**:
>   * Start: `uv tool run --from git+https://github.com/oraios/serena serena start-mcp-server --context claude-code --project-from-cwd`
>   * Index: `uv tool run --from git+https://github.com/oraios/serena serena project index .`
> * **Workflow**:
>   1. Use `serena` (via MCP) to get a high-level overview or find specific logic.
>   2. Use `serena project index .` periodically to ensure context is up to date.
>   3. Only request full file content via standard tools if MCP summaries are insufficient.
> * **Context Maintenance**: Use serena to update or refresh context when moving between different modules of the project.