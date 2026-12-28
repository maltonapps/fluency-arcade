/** What a guest leaves behind: browser settings only. */
export function GuestSection() {
  return (
    <>
      <h2>Playing as a guest</h2>
      <p>
        On the website, you can play without an account. As a guest, nothing
        that identifies you is kept on our servers. The language you chose is
        kept in one cookie, so each page arrives in that language; it is sent
        with each page you load and not stored anywhere else. Your other
        settings (sound, game options, and the Wordbook&apos;s tab and filters)
        stay in your browser&apos;s local storage and are never sent to us. The
        word lessons you finish are kept there too; if you sign in, they are
        added to your account and removed from the browser.
      </p>
    </>
  );
}
