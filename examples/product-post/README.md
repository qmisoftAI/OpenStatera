# Example: a product post for the EU and China

English | [中文](README.cn.md)

A small AI agent writes a product post for two markets, adds the AI notice, and has to ask you before it publishes.
Everything runs on your computer, and "publishing" only writes a file to `published/`.

## Try it
You need Node.js 22 or newer.

```bash
git clone https://github.com/qmisoftAI/OpenStatera.git
cd OpenStatera/examples/product-post
npx openstatera protect      # choose the entry that ends with product-post/.mcp.json
node agent.mjs --sample      # ready-made texts, no AI model needed
```

`protect` asks you for a new approval passcode. The approval page then opens as soon as the agent wants to publish:
approve one post, reject the other and see what happens.

To let a real local model write the posts, start [Ollama](https://ollama.com), pull a model and run `node agent.mjs`.
It takes the first installed model, or the one named in `OLLAMA_MODEL`.

You can also open this folder in Claude Code and ask: *"Write a product post for China and publish it."* Claude's model
does not run locally, and its built-in tools do not go through OpenStatera.

When you are done: `npx openstatera unprotect`. It restores **all** AI apps you protected, not only this example.

## What happens
| Step | EU | China |
|---|---|---|
| The agent looks up the rules | `eu-aia-art50-2`, `eu-aia-art50-4` | `cn-lbl-explicit-text`, `cn-lbl-user-declare` |
| Visible notice, added by code | "This text was written with AI." | 本文由人工智能生成。 |
| Checked before publishing, without AI | yes | yes |
| You decide | on the approval page | on the approval page |

## What the rules ask for
- **China:** where the labelling rules apply, AI-generated text needs a visible notice that names AI and says that the text was generated.
  Whoever publishes it online also declares it to the platform.
- **EU:** an ordinary product post usually needs no notice. The duty in Art. 50(4) is about deepfakes and about texts that inform the
  public on matters of public interest, and it has an exception for human review with editorial responsibility. Art. 50(2) applies
  to the provider of the AI system. The notice for the EU is this example's own, stricter house rule.

The file also carries an `AIGC` label with the five elements from `cn-lbl-implicit-metadata`. Where the label belongs depends on the
file format; its place in this HTML file is only an illustration.

The rule packs are drafts, their legal review is pending, and this is not legal advice.

## Use it for your own work
- `product.json`: your product facts.
- `publisher.mjs`: replace `publish()` with a call to your shop or social media account. Every publication still waits for you.
- `agent.mjs`: the steps, languages and notices.
- `.mcp.json`: the tools the agent may see. After adding one, run `npx openstatera protect` again.

The limits of the protection are described in [docs/protect.md](../../docs/protect.md#what-this-does-not-protect-against).
