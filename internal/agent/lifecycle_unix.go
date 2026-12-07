//go:build !windows

package agent

import (
	"os"
	"syscall"
)

func reexecBinary(exePath string) error {
	return syscall.Exec(exePath, os.Args, os.Environ())
}
