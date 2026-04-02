{
  description = "Node.js development environment with Biome and Oxlint";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, utils }:
    utils.lib.eachDefaultSystem (system:
      let
        pkgs = import nixpkgs { inherit system; };
      in
      {
        devShells.default = pkgs.mkShell {
          buildInputs = with pkgs; [
            # Node.js (defaults to the latest LTS in unstable)
            nodejs_24
            
            # Fast Rust-based tooling
            biome
            oxlint
            oxfmt

            # Optional: Package managers
            nodePackages.pnpm
            yarn
          ];

          shellHook = ''
            echo "--- Node.js Dev Environment ---"
            echo "Node:  $(node --version)"
            echo "Biome: $(biome --version)"
            echo "Oxlint: $(oxlint --version)"
            echo "-------------------------------"
          '';
        };
      });
}