# Assets — pasta planejada

Nenhum GLB ou .blend foi produzido neste pacote. A arte de referência está em `../references/arte_referencia_principal.png`.

Estrutura futura:

```text
assets/
  source/                 # .blend e arquivos-fonte
  materials/              # fontes e texturas originais
  metadata/               # manifestos de meshes, colliders e animações
  pipeline/               # scripts de exportação e validação
public/assets/
  glb/
    marble.glb
    straight_track.glb
    ...
  thumbnails/
    marble.png
    straight_track.png
    ...
```

Siga docs/03_ASSETS_3D.md. Antes dos GLBs finais, produzir grayboxes equivalentes e validar os contratos de tamanho e física. A referência conceitual deve orientar o material visual, não ser aplicada como textura às peças.
