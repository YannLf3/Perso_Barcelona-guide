<?php

declare(strict_types=1);

?>
<template id="tour-modal-template" data-persons="<?= e(t('tours.persons')) ?>" data-photo-of="<?= e(t('modal.photo_of')) ?>" data-offer-format="<?= e(t('tours.offer_format')) ?>" data-offer-private="<?= e(t('tours.offer_private')) ?>" data-offer-small="<?= e(t('tours.offer_small')) ?>" data-offer-school="<?= e(t('tours.offer_school')) ?>">
    <dialog class="fixed inset-0 m-auto h-[min(800px,calc(100vh-4rem))] max-h-[calc(100vh-4rem)] w-[min(920px,calc(100vw-2rem))] overflow-hidden rounded-[20px] border-0 bg-ui-modal-bg p-0 shadow-[0_24px_80px_rgba(26,15,0,0.28)] backdrop:bg-[rgba(26,15,0,0.55)] backdrop:backdrop-blur-[4px] mobile:inset-[auto_0_0_0] mobile:m-0 mobile:h-[90vh] mobile:max-h-[90vh] mobile:w-screen mobile:max-w-[100vw] mobile:animate-modal-slide-up mobile:rounded-[24px_24px_0_0]" aria-labelledby="tour-modal-title">
        <button type="button" class="absolute top-3 right-3 z-[2] flex font-[family-name:Arial] size-10 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 text-[1.5rem] leading-none text-site-ink transition-[background-color,transform] duration-200 ease-[ease] hover:scale-105 hover:bg-white focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent" data-modal-close aria-label="<?= e(t('modal.close')) ?>">
            <span aria-hidden="true">&times;</span>
        </button>
        <div class="grid h-full min-h-0 grid-cols-2 mobile:flex mobile:h-full mobile:max-h-full mobile:flex-col">
            <figure class="relative m-0 max-h-[calc(100vh-2rem)] min-h-[280px] overflow-hidden bg-sand mobile:h-[30vh] mobile:max-h-60 mobile:min-h-[200px] mobile:shrink-0" data-modal-media aria-roledescription="carousel" aria-label="<?= e(t('modal.photos')) ?>">
                <div class="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-site-accent [&::-webkit-scrollbar]:hidden" data-carousel-track tabindex="0"></div>
                <button type="button" class="left-3 absolute top-1/2 z-[1] flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 font-[family-name:Arial] text-[1.6rem] leading-none text-site-ink shadow-[0_2px_10px_rgba(26,15,0,0.25)] transition-[background-color,transform] duration-200 ease-[ease] hover:bg-white focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent motion-reduce:transition-none" data-action="carousel-prev" aria-label="<?= e(t('modal.prev_photo')) ?>" hidden><span aria-hidden="true">&lsaquo;</span></button>
                <button type="button" class="right-3 absolute top-1/2 z-[1] flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-0 bg-white/95 font-[family-name:Arial] text-[1.6rem] leading-none text-site-ink shadow-[0_2px_10px_rgba(26,15,0,0.25)] transition-[background-color,transform] duration-200 ease-[ease] hover:bg-white focus-visible:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent motion-reduce:transition-none" data-action="carousel-next" aria-label="<?= e(t('modal.next_photo')) ?>" hidden><span aria-hidden="true">&rsaquo;</span></button>
                <div class="absolute inset-x-0 bottom-2 z-[1] flex justify-center gap-0.5" data-carousel-dots hidden></div>
                <p class="sr-only" data-carousel-status aria-live="polite"></p>
            </figure>
            <div class="m-0 flex max-h-[calc(100vh-2rem)] min-h-[280px] items-center justify-center overflow-hidden bg-[linear-gradient(135deg,#f0e6d3_0%,#e2d0b5_100%)] p-8 mobile:h-[30vh] mobile:max-h-60 mobile:min-h-[200px] mobile:shrink-0" data-modal-placeholder hidden>
                <p class="text-center font-body text-[0.9rem] text-ui-muted"><?= e(t('modal.tour_no_image')) ?></p>
            </div>
            <div class="flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-8 [scrollbar-color:#d4780a_#f0e6d3] [scrollbar-width:thin] mobile:flex-1 mobile:px-6 mobile:pt-6 mobile:pb-10">
                <h2 class="pr-10 font-heading text-[clamp(1.35rem,3vw,1.75rem)] font-extrabold leading-[1.2] text-ui-modal-title" id="tour-modal-title" data-modal-title></h2>
                <p class="-mt-2 font-heading text-[1.1rem] font-bold leading-[1.45] text-ui-modal-tagline" data-modal-tagline></p>
                <dl class="flex gap-6">
                    <div class="flex flex-col gap-[0.15rem]">
                        <dt class="font-heading text-[0.65rem] font-bold uppercase tracking-[0.1em] text-ui-card-label"><?= e(t('tours.duration')) ?></dt>
                        <dd class="font-heading text-[1rem] font-bold text-ui-card-value" data-modal-duration></dd>
                    </div>
                    <div class="flex flex-col gap-[0.15rem]">
                        <dt class="font-heading text-[0.65rem] font-bold uppercase tracking-[0.1em] text-ui-card-label"><?= e(t('tours.capacity')) ?></dt>
                        <dd class="font-heading text-[1rem] font-bold text-ui-card-value" data-modal-capacity></dd>
                    </div>
                </dl>
                <div class="grid flex-1 content-start gap-[0.9em] font-body text-[1.08rem] leading-[1.75] text-ui-modal-text" data-modal-summary></div>
                <a href="#contact-form" class="mt-6 inline-block self-start rounded-[var(--ui-radius-btn,0.5rem)] bg-ui-card-btn-bg px-[1.4em] py-[0.7em] font-heading text-[0.85rem] font-bold tracking-[0.05em] text-ui-card-btn-text transition-colors duration-200 ease-[ease] hover:bg-ui-card-btn-hover focus-visible:bg-ui-card-btn-hover focus-visible:outline-none" data-modal-book><?= e(t('modal.tour_book')) ?></a>
            </div>
        </div>
    </dialog>
</template>
<template id="tour-slide-template">
    <img class="block h-full w-full shrink-0 snap-center snap-always object-cover" alt="" decoding="async">
</template>
<template id="tour-dot-template">
    <button type="button" class="group grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-white" data-action="carousel-go" aria-current="false">
        <span class="block size-2 rounded-full bg-white/60 shadow-[0_0_4px_rgba(26,15,0,0.6)] transition-transform duration-200 group-aria-[current=true]:scale-125 group-aria-[current=true]:bg-white motion-reduce:transition-none" aria-hidden="true"></span>
    </button>
</template>
