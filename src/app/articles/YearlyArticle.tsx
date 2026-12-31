import styled from "@emotion/styled";
import type { MDXContent } from "mdx/types";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { MdClose } from "react-icons/md";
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

/** Figure 内の画像の高さ（横並びの画像の高さを揃えるため固定する） */
const FIGURE_IMG_HEIGHT = 300;
const FIGURE_IMG_HEIGHT_SP = 200;
const SP_MEDIA = "@media screen and (max-width: 500px)";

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
    height: ${FIGURE_IMG_HEIGHT}px;
    width: auto;
    flex-shrink: 0;
    display: block;

    ${SP_MEDIA} {
      height: ${FIGURE_IMG_HEIGHT_SP}px;
    }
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

  .number {
    width: 32px;
    color: #39c;
    text-decoration: none;
    flex: 32px 0 0;
    display: block;
  }
`;

const FootnotePopupBox = styled.aside`
  /* 本文（PageWrapper の余白 + Main の最大幅）と左端・幅を揃える */
  width: min(800px, calc(100% - 112px));
  max-height: 50vh;
  padding: 64px 40px 28px 0;
  box-sizing: border-box;
  color: #333;
  font-size: 14px;
  line-height: 1.7;
  /* 上の余白部分だけをフェードさせ、文字の背後は白 90% で塗る */
  background: linear-gradient(
    to bottom,
    rgba(255, 255, 255, 0) 0,
    rgba(255, 255, 255, 0.9) 56px
  );
  overflow-y: auto;
  position: fixed;
  left: 56px;
  bottom: 0;
  z-index: 100;
  display: flex;

  ${SP_MEDIA} {
    width: calc(100% - 60px);
    left: 30px;
  }

  .number {
    color: #39c;
    flex: 32px 0 0;
  }

  .close {
    padding: 4px;
    color: #666;
    font-size: 20px;
    background: none;
    border: none;
    cursor: pointer;
    position: absolute;
    top: 60px;
    right: 0;
    display: flex;
  }
`;

const DummyBox = styled.div`
  height: ${FIGURE_IMG_HEIGHT}px;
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

  ${SP_MEDIA} {
    height: ${FIGURE_IMG_HEIGHT_SP}px;
  }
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

/**
 * 脚注の本文を保持し、クリックされた脚注を画面下部に表示するためのコンテキスト
 */
interface FootnoteContextValue {
  contents: React.RefObject<Map<string, React.ReactNode>>;
  active: string | null;
  setActive: (n: string | null) => void;
}

const FootnoteContext = createContext<FootnoteContextValue | null>(null);

const Fn = ({ n }: { n: string }) => {
  const context = useContext(FootnoteContext);
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // 修飾キー付きのクリック（新しいタブで開く等）はブラウザの既定の挙動に任せる
    if (!context || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    context.setActive(context.active === n ? null : n);
  };
  return (
    <FnAnchor href={`#footnote${n}`} id={`fn${n}`} onClick={onClick}>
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
  const context = useContext(FootnoteContext);
  useEffect(() => {
    context?.contents.current.set(n, children);
  }, [context, n, children]);

  return (
    <li id={`footnote${n}`}>
      <a className="number" href={`#fn${n}`}>{`[${n}]`}</a>
      <div>{children}</div>
    </li>
  );
};

/**
 * クリックされた脚注を画面下部に表示する
 */
const FootnotePopup = () => {
  const context = useContext(FootnoteContext);
  const ref = useRef<HTMLElement>(null);
  const active = context?.active ?? null;
  const setActive = context?.setActive;

  useEffect(() => {
    if (active === null || !setActive) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActive(null);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setActive(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
    };
  }, [active, setActive]);

  if (!context || active === null) {
    return null;
  }
  return (
    <FootnotePopupBox ref={ref} aria-label={`脚注 ${active}`}>
      <span className="number">[{active}]</span>
      <div>{context.contents.current.get(active)}</div>
      <button
        type="button"
        className="close"
        aria-label="閉じる"
        onClick={() => context.setActive(null)}
      >
        <MdClose />
      </button>
    </FootnotePopupBox>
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
  const contents = useRef(new Map<string, React.ReactNode>());
  const [active, setActive] = useState<string | null>(null);

  return (
    <PageWrapper title={title} path="/articles">
      <Main>
        <PageTitle>{title}</PageTitle>
        <AssetDirContext.Provider value={assetDir}>
          <FootnoteContext.Provider value={{ contents, active, setActive }}>
            <Article components={components} />
            <FootnotePopup />
          </FootnoteContext.Provider>
        </AssetDirContext.Provider>
      </Main>
    </PageWrapper>
  );
};

export default YearlyArticle;
