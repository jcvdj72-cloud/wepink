import { ClosingBanner } from "@/components/landing/closing-banner";
import { EditorialIntro } from "@/components/landing/editorial-intro";
import { EditorialSecondary } from "@/components/landing/editorial-secondary";
import { Hero } from "@/components/landing/hero";
import { MediaFeature } from "@/components/landing/media-feature";
import { TextMedia } from "@/components/landing/text-media";
import { VideoFusion } from "@/components/landing/video-fusion";
import { WarpShowcase } from "@/components/landing/warp-showcase";
import type { Category, Product } from "@/lib/products";
import { getStoreSettings } from "@/lib/settings";
import { createPublicClient } from "@/lib/supabase/public";
import { generalMessage, whatsappLink } from "@/lib/whatsapp";

export const instant = false;

export default async function LandingPage() {
  const settings = await getStoreSettings();

  let categories: Category[] = [];
  let products: Product[] = [];
  let newest: Product[] = [];

  try {
    const supabase = createPublicClient();

    const [categoriesResult, productsResult, newestResult] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("sort_order")
        .order("name")
        .limit(32),
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .order("sort_order")
        .order("name")
        .limit(5),
    ]);

    categories = categoriesResult.data ?? [];
    products = productsResult.data ?? [];
    newest = newestResult.data ?? [];
  } catch {
    // Sin conexión la landing mantiene su estructura y sus placeholders.
  }

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  const featured = products.filter((product) => product.is_featured);
  const madeToOrder = products.filter(
    (product) => product.availability === "made_to_order",
  );

  const showcase = featured[0] ?? products[0] ?? null;
  const storyProduct = madeToOrder[0] ?? products[1] ?? products[0] ?? null;
  const moreProducts =
    products.length > 3
      ? [...products.slice(3), ...products.slice(0, 3)]
      : products;

  const whatsappUrl = whatsappLink(
    settings.whatsapp,
    generalMessage(settings.storeName),
  );

  const nameOf = (product: Product | null) =>
    product?.category_id
      ? (categoryNames.get(product.category_id) ?? null)
      : null;

  const media = settings.landingMedia;

  return (
    <>
      <Hero
        storeName={settings.storeName}
        tagline={settings.tagline}
        whatsappUrl={whatsappUrl}
        heroImage={media.heroImage}
      />

      <EditorialIntro
        storeName={settings.storeName}
        tagline={settings.tagline}
      />

      <VideoFusion
        video={media.video1}
        poster={media.video1Poster}
        video3={media.video3}
      />

      <EditorialSecondary />

      <WarpShowcase
        products={newest.length > 0 ? newest : products.slice(0, 5)}
        categories={categories}
        settings={settings}
      />

      <MediaFeature
        product={showcase}
        categoryName={nameOf(showcase)}
        settings={settings}
        mediaFeature={media.mediaFeature}
      />

      <TextMedia
        product={storyProduct}
        categoryName={nameOf(storyProduct)}
        settings={settings}
        whatsappUrl={whatsappUrl}
        textMediaImage={media.textMediaImage}
      />

      <WarpShowcase
        id="descubre"
        eyebrow="Para ti"
        title="Descubre más"
        products={moreProducts}
        categories={categories}
        settings={settings}
      />

      <ClosingBanner closingBanner={media.closingBanner} />
    </>
  );
}
