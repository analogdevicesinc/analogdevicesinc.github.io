:body-class: landing-page

ADI Open Source
===============

.. hero:: Open code,
   :word: ship faster.

   Explore our open source solutions to build with confidence.

.. cards:: Repositories
   :class: grid repositories
   :category: Documentation

.. section:: New releases
   :class: release-showcase
   :category: What's new

   .. container:: release-grid

      .. container:: release-card release-featured

         .. rubric:: libiio ``v1.0.0``
            :class: release-name

         First stable 1.x release, with block-based streaming and a new
         binary IIOD protocol.

         .. container:: release-links

            :external+libiio:doc:`API migration guide <migration>`
            :git-libiio:`Release <releases/tag/v1.0.0+>`

      .. container:: release-card

         .. rubric:: ADALM-PLUTO ``v0.40``
            :class: release-name

         PlutoSDR firmware with Linux 6.12.77 and Buildroot 2026.02.

         .. container:: release-links

            :external+system-level:ref:`Update guide <pluto firmware>`
            :git-plutosdr-fw:`Release <releases/tag/v0.40+>`

      .. container:: release-card

         .. rubric:: ADALM2000 ``v0.34``
            :class: release-name

         M2K firmware with Linux 6.12.77 and Buildroot 2026.02.

         .. container:: release-links

            :external+system-level:ref:`Update guide <m2k firmware>`
            :git-m2k-fw:`Release <releases/tag/v0.34+>`

.. section:: Games
   :class: games

   .. container:: event-banner

      .. container:: event-banner-title

         Games

      .. container:: event-banner-meta

         Quick games in the ADI Arcade

.. cards-collection:: Evaluation boards
   :class: grid eval
   :category: User guides
   :filter-label: eval user-guide
   :view-all: system-level/solutions/reference-designs/

.. cards-collection:: Learning
   :class: grid learning
   :category: Hands-on
   :filter-label: workshop
   :tabs: workshop tutorial demo
   :view-all: system-level/learning/

.. section:: Sponsoring
   :class: sponsorship
   :category: Giving back

   Open source is a shared effort, we support the projects that help us
   build, test, and collaborate.

   .. container:: sponsor-feature

      .. container:: sponsor-copy

         .. container:: sponsor-tier

            Silver sponsor · 2026

         .. rubric:: labgrid
            :class: sponsor-name

         From quick hardware tests to continuous testing.

         labgrid is an embedded board control python library with a focus on
         testing, development and general automation. It includes a remote
         control layer to control boards connected to other hosts.

         .. container:: sponsor-link

            `Explore labgrid’s documentation → <https://labgrid.readthedocs.io/en/latest/>`__

      .. container:: sponsor-badge

         .. image:: badges/labgrid.svg
            :alt: labgrid — Silver sponsor, 2026
            :width: 280px
