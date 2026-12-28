/** A CSS module's class names, as each site's bundler gives them. */
declare module "*.module.css" {
  const classes: Readonly<Record<string, string>>;

  export default classes;
}
