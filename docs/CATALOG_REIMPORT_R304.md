# r304 service reimport comparison

Service fees now compare authored label/price projection for preview status, not protected retained fee metadata. Otherwise repeated identical import would keep creating changed drafts after safety metadata was added. Actual API repeat of published service returns same/emptybatch while preserving current fee state/metadata. New prices/labels still changed.982regular/lint/108rules passed. Local only, productionb70dfa2unchanged. Coherent exactbuild/compatibility gate pending.
