import {
  DEFAULT_INTERFACE_LANG,
  type InterfaceLang,
  isInterfaceLang,
} from "@fluency-arcade/core/i18n/interfaceLangs";

/** A page read again with no answer from the site: the language and title its document keeps meanwhile. */
export interface Lost {
  lost: true;
  lang: InterfaceLang;
  title: string;
}

export const isLost = (page: object): page is Lost => "lost" in page;

/**
 * What a page's `clientLoader` gives: the server's answer, or `Lost` when
 * the connection or the site itself fails, where React Router would swap the
 * page for its error page. A redirect goes on to the router.
 */
export async function orLost<T>(serverLoader: () => Promise<T>) {
  try {
    return await serverLoader();
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }

    console.error(error);

    const { lang } = document.documentElement;
    const lost: Lost = {
      lost: true,
      lang: isInterfaceLang(lang) ? lang : DEFAULT_INTERFACE_LANG,
      title: document.title,
    };

    return lost;
  }
}
