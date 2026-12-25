"""PyTorch dataset/loaders. Eval uses preprocessing.preprocess_image (identical to the backend)."""
from __future__ import annotations

from pathlib import Path

import torch
from torch.utils.data import DataLoader, Dataset
from torchvision import transforms as T

from .preprocessing import PreprocessSpec, load_rgb, preprocess_image, to_chw_array
from .splits import Sample, Splits

_TV_INTERP = {"bilinear": T.InterpolationMode.BILINEAR, "bicubic": T.InterpolationMode.BICUBIC}


def build_train_transform(spec: PreprocessSpec, aug: dict) -> T.Compose:
    interp = _TV_INTERP[spec.interpolation]
    ops: list = [T.RandomResizedCrop(spec.crop, scale=tuple(aug["random_resized_crop_scale"]), interpolation=interp)]
    if aug["horizontal_flip"] > 0:
        ops.append(T.RandomHorizontalFlip(aug["horizontal_flip"]))
    if aug["rotation_degrees"] > 0:
        ops.append(T.RandomRotation(aug["rotation_degrees"], interpolation=interp))
    if aug["color_jitter"] > 0:
        c = aug["color_jitter"]
        ops.append(T.ColorJitter(brightness=c, contrast=c, saturation=c, hue=min(c / 2, 0.5)))
    return T.Compose(ops)


class DogBreedDataset(Dataset):
    def __init__(self, images_dir: Path, samples: list[Sample], spec: PreprocessSpec, train_transform=None):
        self.images_dir, self.samples, self.spec, self.train_transform = images_dir, samples, spec, train_transform

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, i: int):
        rel, label = self.samples[i]
        img = load_rgb(self.images_dir / rel)
        if self.train_transform is not None:
            arr = to_chw_array(self.train_transform(img), self.spec)  # same normalization as eval
        else:
            arr = preprocess_image(img, self.spec)
        return torch.from_numpy(arr), label


def make_loaders(cfg: dict, splits: Splits, images_dir: Path, spec: PreprocessSpec, seed: int,
                 which: tuple[str, ...] = ("train", "val", "test")) -> dict[str, DataLoader]:
    bs, nw = cfg["training"]["batch_size"], cfg["data"]["num_workers"]
    pin = torch.cuda.is_available()
    loaders = {}
    for name in which:
        is_train = name == "train"
        ds = DogBreedDataset(images_dir, getattr(splits, name), spec,
                             build_train_transform(spec, cfg["augmentation"]) if is_train else None)
        gen = torch.Generator().manual_seed(seed)
        loaders[name] = DataLoader(ds, batch_size=bs, shuffle=is_train, drop_last=is_train, num_workers=nw,
                                   pin_memory=pin, persistent_workers=nw > 0, generator=gen if is_train else None)
    return loaders
