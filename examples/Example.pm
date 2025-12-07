package Example;

1;

=pod

=head1 NAME

Example - A sample Perl module with POD documentation

=head1 SYNOPSIS

  use Example;
  
  my $obj = Example->new();
  $obj->do_something();

=head1 DESCRIPTION

This is an example module that demonstrates POD (Plain Old Documentation)
formatting. POD is the standard documentation format for Perl modules.

You can preview this documentation in VS Code by pressing B<Ctrl+Shift+V>
(or B<Cmd+Shift+V> on Mac).

=head2 Features

POD supports various formatting options:

=over 4

=item *

B<Bold text> using BE<lt>E<gt>

=item *

I<Italic text> using IE<lt>E<gt>

=item *

C<Code text> using CE<lt>E<gt>

=item *

L<Links|https://perldoc.perl.org/perlpod> using LE<lt>E<gt>

=item *

F<filenames> using FE<lt>E<gt>

=back

=head2 Verbatim Blocks

Indented paragraphs are treated as verbatim blocks:

  sub example {
      my ($self, $param) = @_;
      return $param * 2;
  }

=head1 METHODS

=head2 new

  my $obj = Example->new(%options);

Creates a new instance of the module.

=head3 Options

=over 4

=item debug

Enable debug mode (default: 0)

=item verbose

Enable verbose output (default: 0)

=back

=head2 do_something

  $obj->do_something();

Performs the main operation of the module.

=head1 AUTHOR

Your Name E<lt>your.email@example.comE<gt>

=head1 COPYRIGHT AND LICENSE

Copyright (C) 2025 by Your Name

This library is free software; you can redistribute it and/or modify
it under the same terms as Perl itself.

=head1 SEE ALSO

L<perlpod>, L<Pod::Simple>, L<Pod::Simple::XHTML>

=cut

package Example;
use strict;
use warnings;

sub new {
    my ($class, %options) = @_;
    return bless {%options}, $class;
}

sub do_something {
    my ($self) = @_;
    print "Doing something...\n";
}

1;
