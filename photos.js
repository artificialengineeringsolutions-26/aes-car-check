/* The switch for every photo on this site that was not taken or drawn by AES. false = off (a drawing is shown), true = on.
   Off is the default until Mohamed Mustafa decides. To turn a set on: change its word to true. For "adverts", also
   delete the line img/ from .vercelignore, so that the 23 copied files go out with the site. The tests check both. */
window.BELYA_PHOTOS = {
  adverts: false,   /* index.html: photos copied from adverts into img/, and photos shown straight from Gumtree's and Manheim's servers */
  guide: false      /* inspect.html: 16 photos from Wikimedia Commons, each shown with its author and licence */
};
