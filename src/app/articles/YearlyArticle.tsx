import styled from "@emotion/styled";
import type { MDXContent } from "mdx/types";
import { createContext, useContext } from "react";
import Anchor from "@/components/common/Anchor";
import H2 from "@/components/common/H2";
import H3Inner from "@/components/common/H3";
import PageTitle from "@/components/common/PageTitle";
import PageWrapper from "@/components/common/PageWrapper";

const Main = styled.main`
  max-width: 800px;
  text-align: justify;
`;

const H4 = styled.h4`
  margin-bottom: 0;
`;

const Paragraph = styled.p`
  line-height: 1.7;
`;

const Ul = styled.ul`
  line-height: 1.7;
`;

const Figure = styled.figure`
  width: 100%;
  margin: 24px 0;
  display: flex;
  flex-direction: column;
  align-items: center;

  .imgbox {
    max-width: 100%;
    display: flex;
    gap: 16px;
    overflow-x: scroll;
  }

  img {
    max-width: 90%;
    max-height: 300px;
    margin: auto;
    display: block;
  }

  figcaption {
    color: #666;
    text-align: center;
    margin-top: 16px;
  }
`;

const FnAnchor = styled.a`
  color: #39c;
  text-decoration: none;
  margin: 0 2px;

  /* 上付き文字で行ボックスが押し広げられないようにする */
  sup {
    font-size: 75%;
    line-height: 0;
    position: relative;
    top: -0.5em;
    vertical-align: baseline;
  }
`;

const Blockquote = styled.blockquote`
  line-height: 1.7;
  color: #39c;
  border-left: solid 1px #39c;
  margin: 0;
  padding: 4px 0 4px 24px;
`;

const Footnotes = styled.ul`
  color: #666;
  font-size: 14px;
  margin-top: 24px;
  padding: 16px 0 0 0;
  border-top: solid 1px #ddd;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;

  li {
    display: flex;
  }

  a {
    width: 32px;
    color: #39c;
    text-decoration: none;
    flex: 32px 0 0;
    display: block;
  }
`;

const DummyBox = styled.div`
  height: 300px;
  max-width: 90%;
  margin: auto;
  padding: 16px;
  box-sizing: border-box;
  color: #999;
  font-size: 14px;
  text-align: center;
  background: #eee;
  border: dashed 1px #ccc;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

/**
 * 写真が用意できるまでの仮置き用コンポーネント
 */
const Dummy = ({ alt, ratio = 3 / 2 }: { alt: string; ratio?: number }) => {
  return (
    <DummyBox role="img" aria-label={alt} style={{ aspectRatio: ratio }}>
      {alt}
    </DummyBox>
  );
};

/**
 * src/assets 配下の画像の URL 一覧（キーは src/assets からの相対パス）
 */
const assetUrls = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("/src/assets/**/*.{webp,png,jpg,jpeg,gif,svg}", {
      eager: true,
      import: "default",
    }),
  ).map(([key, url]) => [key.replace(/^\/src\/assets\//, ""), url]),
);

/**
 * 記事ごとの画像ディレクトリ（src/assets からの相対パス）
 */
const AssetDirContext = createContext<string | undefined>(undefined);

/**
 * パス指定で画像を表示する
 * path は assetDir からの相対パス（assetDir 未指定時は src/assets からの相対パス）
 */
const Img = ({ path, alt }: { path: string; alt: string }) => {
  const assetDir = useContext(AssetDirContext);
  const key = assetDir ? `${assetDir}/${path}` : path;
  const src = assetUrls[key];
  if (!src) {
    if (import.meta.env.DEV) {
      throw new Error(`画像が見つかりません: src/assets/${key}`);
    }
    console.error(`画像が見つかりません: src/assets/${key}`);
  }
  return <img src={src} alt={alt} />;
};

const H3 = ({ children }: { children: React.ReactNode }) => {
  return <H3Inner style={{ marginTop: "24px" }}>{children}</H3Inner>;
};

const Fn = ({ n }: { n: string }) => {
  return (
    <FnAnchor href={`#footnote${n}`} id={`fn${n}`}>
      <sup>[{n}]</sup>
    </FnAnchor>
  );
};

const FootnoteItem = ({
  n,
  children,
}: {
  n: string;
  children: React.ReactNode;
}) => {
  return (
    <li id={`footnote${n}`}>
      <a href={`#fn${n}`}>{`[${n}]`}</a>
      {children}
    </li>
  );
};

const components = {
  h2: H2,
  h3: H3,
  h4: H4,
  p: Paragraph,
  ul: Ul,
  a: Anchor,
  Figure,
  Img,
  Dummy,
  Blockquote,
  Fn,
  Footnotes,
  FootnoteItem,
};

interface YearlyArticleProps {
  title: string;
  Article: MDXContent;
  /** 記事内の <Img path="..." /> の基準となるディレクトリ（src/assets からの相対パス） */
  assetDir?: string;
}

const YearlyArticle = ({ title, Article, assetDir }: YearlyArticleProps) => {
  return (
    <PageWrapper title={title} path="/articles">
      <Main>
        <PageTitle>{title}</PageTitle>
        <AssetDirContext.Provider value={assetDir}>
          <Article components={components} />
        </AssetDirContext.Provider>
      </Main>
    </PageWrapper>
  );
};

export default YearlyArticle;
