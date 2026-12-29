// Space shell: runtime theme, viewer time zone cookie (client-facing times), push. Chrome lives in
// the group layouts: (public) = site header + footer (G11, G25), (studio) = admin shell (G0 Kajabi).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ViewerZoneScript } from "@/components/ViewerZoneScript/ViewerZoneScript";
import { spaceMarks, spaceTheme } from "@/features/branding/api/branding";
import { ThemeStyle } from "@/features/branding/components/ThemeStyle";
import { spaceCss } from "@/features/branding/theme";
import { currentViewer } from "@/lib/auth/currentViewer";
import { siteViewer } from "@/lib/auth/siteViewers";
import { getRepo } from "@/lib/data/getRepo";
import { pushPublicKey } from "@/lib/push/getPushSender";
import styles from "./layout.module.css";
import { NotificationTap } from "./NotificationTap";
import { PushHeal } from "./PushHeal";
import { spaceIconSrc } from "./spaceIcon";

export async function generateMetadata({
  params,
}: LayoutProps<"/[space]">): Promise<Metadata> {
  const viewer = await currentViewer((await params).space);
  if (!viewer) return {};
  const { space } = await siteViewer(viewer);
  const uploaded = spaceIconSrc(await spaceMarks(getRepo(), space.id));
  const icon = uploaded ?? "/brand-icon.svg";
  return {
    title: {
      default: space.name,
      template: `%s · ${space.name}`,
    },
    manifest: "/manifest.webmanifest",
    icons: { icon, apple: uploaded ?? undefined },
  };
}

export default async function SpaceLayout({
  children,
  params,
}: LayoutProps<"/[space]">) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const pushKey = pushPublicKey();
  const theme = await spaceTheme(getRepo(), (await siteViewer(viewer)).space.id);
  return (
    <div className={styles.shell} data-look={theme.look}>
      <ThemeStyle css={spaceCss(theme)} />
      <ViewerZoneScript />
      {pushKey ? (
        <>
          <PushHeal publicKey={pushKey} profileId={viewer.profile?.id ?? null} />
          <NotificationTap />
        </>
      ) : null}
      {children}
    </div>
  );
}
