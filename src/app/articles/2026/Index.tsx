import YearlyArticle from "../YearlyArticle";
import Article from "./article.mdx";

const Index = () => {
  return (
    <YearlyArticle
      title="2026 年を振り返って"
      Article={Article}
      assetDir="2026"
    />
  );
};

export default Index;
