import mdx from "@mdx-js/rollup";
import react from "@vitejs/plugin-react-swc";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import {
  rehypeRemoveNewlines,
  remarkFootnotes,
  remarkJoinLines,
} from "./mdx-plugins";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    {
      enforce: "pre",
      ...mdx({
        jsxImportSource: "@emotion/react",
        remarkPlugins: [remarkFootnotes, remarkJoinLines],
        rehypePlugins: [rehypeRemoveNewlines],
      }),
    },
    react({ jsxImportSource: "@emotion/react" }),
    tsconfigPaths({ loose: true }),
  ],
  server: {
    host: true,
    port: 3000,
  },
});
